const express = require("express");
const pool = require("../config/database");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

/*
|--------------------------------------------------------------------------
| GET ACTIVE STOP LOCATIONS
|--------------------------------------------------------------------------
| GET /api/stop-locations
| Used by passenger pickup selection and admin schedules.
|--------------------------------------------------------------------------
*/

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        sl.location_id,
        sl.name,
        sl.address,
        sl.city,
        COALESCE(
          ARRAY_AGG(rs.route_id ORDER BY rs.route_id)
            FILTER (WHERE rs.route_id IS NOT NULL),
          ARRAY[]::INTEGER[]
        ) AS route_ids
      FROM stop_locations sl
      LEFT JOIN route_stops rs
        ON rs.location_id = sl.location_id
      WHERE sl.active = TRUE
      GROUP BY
        sl.location_id,
        sl.name,
        sl.address,
        sl.city
      ORDER BY sl.city ASC, sl.name ASC
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Get stop locations error:", error);

    res.status(500).json({
      message: "Failed to fetch stop locations.",
    });
  }
});

/*
|--------------------------------------------------------------------------
| GET ALL STOP LOCATIONS FOR ADMIN
|--------------------------------------------------------------------------
| GET /api/stop-locations/admin
|--------------------------------------------------------------------------
*/

router.get("/admin", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        sl.location_id,
        sl.name,
        sl.address,
        sl.city,
        sl.active,
        COALESCE(
          ARRAY_AGG(rs.route_id ORDER BY rs.route_id)
            FILTER (WHERE rs.route_id IS NOT NULL),
          ARRAY[]::INTEGER[]
        ) AS route_ids
      FROM stop_locations sl
      LEFT JOIN route_stops rs
        ON rs.location_id = sl.location_id
      GROUP BY
        sl.location_id,
        sl.name,
        sl.address,
        sl.city,
        sl.active
      ORDER BY sl.city ASC, sl.name ASC
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Admin get stop locations error:", error);

    res.status(500).json({
      message: "Failed to fetch admin stop locations.",
    });
  }
});

/*
|--------------------------------------------------------------------------
| CREATE STOP LOCATION
|--------------------------------------------------------------------------
| POST /api/stop-locations
|--------------------------------------------------------------------------
*/

router.post("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { name, address, city } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({
        message: "Location name is required.",
      });
    }

    if (!city || !String(city).trim()) {
      return res.status(400).json({
        message: "City is required.",
      });
    }

    const result = await pool.query(
      `
        INSERT INTO stop_locations
          (name, address, city, active)
        VALUES
          ($1, $2, $3, TRUE)
        RETURNING
          location_id,
          name,
          address,
          city,
          active
      `,
      [
        String(name).trim(),
        address ? String(address).trim() : null,
        String(city).trim(),
      ],
    );

    res.status(201).json({
      message: "Stop location created successfully.",
      location: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "A stop location with this name already exists.",
      });
    }

    console.error("Create stop location error:", error);

    res.status(500).json({
      message: "Failed to create stop location.",
    });
  }
});

/*
|--------------------------------------------------------------------------
| UPDATE STOP LOCATION
|--------------------------------------------------------------------------
| PUT /api/stop-locations/:locationId
|--------------------------------------------------------------------------
*/

router.put(
  "/:locationId",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const locationId = Number(req.params.locationId);
      const { name, address, city, active } = req.body;

      if (!Number.isInteger(locationId) || locationId <= 0) {
        return res.status(400).json({
          message: "Invalid location ID.",
        });
      }

      if (!name || !String(name).trim()) {
        return res.status(400).json({
          message: "Location name is required.",
        });
      }

      if (!city || !String(city).trim()) {
        return res.status(400).json({
          message: "City is required.",
        });
      }

      const result = await pool.query(
        `
          UPDATE stop_locations
          SET
            name = $1,
            address = $2,
            city = $3,
            active = $4
          WHERE location_id = $5
          RETURNING
            location_id,
            name,
            address,
            city,
            active
        `,
        [
          String(name).trim(),
          address ? String(address).trim() : null,
          String(city).trim(),
          active !== false,
          locationId,
        ],
      );

      if (result.rowCount === 0) {
        return res.status(404).json({
          message: "Stop location not found.",
        });
      }

      res.json({
        message: "Stop location updated successfully.",
        location: result.rows[0],
      });
    } catch (error) {
      if (error.code === "23505") {
        return res.status(409).json({
          message: "A stop location with this name already exists.",
        });
      }

      console.error("Update stop location error:", error);

      res.status(500).json({
        message: "Failed to update stop location.",
      });
    }
  },
);

/*
|--------------------------------------------------------------------------
| ASSIGN STOP LOCATION TO ROUTES
|--------------------------------------------------------------------------
| PUT /api/stop-locations/:locationId/routes
|
| Example body:
| {
|   "routeIds": [1, 2]
| }
|--------------------------------------------------------------------------
*/

router.put(
  "/:locationId/routes",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    let client;

    try {
      const locationId = Number(req.params.locationId);
      const routeIds = req.body.routeIds;

      if (!Number.isInteger(locationId) || locationId <= 0) {
        return res.status(400).json({
          message: "Invalid location ID.",
        });
      }

      if (
        !Array.isArray(routeIds) ||
        !routeIds.every((id) => Number.isInteger(Number(id)) && Number(id) > 0)
      ) {
        return res.status(400).json({
          message: "Please provide a valid list of route IDs.",
        });
      }

      const cleanRouteIds = [...new Set(routeIds.map(Number))];

      client = await pool.connect();

      await client.query("BEGIN");

      const locationResult = await client.query(
        `
          SELECT location_id
          FROM stop_locations
          WHERE location_id = $1
            AND active = TRUE
          FOR UPDATE
        `,
        [locationId],
      );

      if (locationResult.rowCount === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          message: "Active stop location not found.",
        });
      }

      if (cleanRouteIds.length > 0) {
        const routesResult = await client.query(
          `
            SELECT route_id
            FROM routes
            WHERE route_id = ANY($1::INTEGER[])
          `,
          [cleanRouteIds],
        );

        if (routesResult.rowCount !== cleanRouteIds.length) {
          await client.query("ROLLBACK");

          return res.status(400).json({
            message: "One or more selected routes do not exist.",
          });
        }
      }

      // Remove the location's old route assignments.
      await client.query(
        `
          DELETE FROM route_stops
          WHERE location_id = $1
        `,
        [locationId],
      );

      // Append the location to the end of every selected route.
      for (const routeId of cleanRouteIds) {
        await client.query(
          `
            INSERT INTO route_stops
              (route_id, location_id, sort_order)
            SELECT
              $1,
              $2,
              COALESCE(MAX(sort_order), 0) + 1
            FROM route_stops
            WHERE route_id = $1
          `,
          [routeId, locationId],
        );
      }

      await client.query("COMMIT");

      res.json({
        message: "Location route assignments updated successfully.",
        routeIds: cleanRouteIds,
      });
    } catch (error) {
      if (client) {
        try {
          await client.query("ROLLBACK");
        } catch (rollbackError) {
          console.error("Rollback error:", rollbackError);
        }
      }

      console.error("Assign location routes error:", error);

      res.status(500).json({
        message: "Failed to assign location to routes.",
      });
    } finally {
      if (client) {
        client.release();
      }
    }
  },
);

/*
|--------------------------------------------------------------------------
| DELETE / DEACTIVATE STOP LOCATION
|--------------------------------------------------------------------------
| DELETE /api/stop-locations/:locationId
|
| The location is deactivated instead of physically deleted.
|--------------------------------------------------------------------------
*/

router.delete(
  "/:locationId",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    let client;

    try {
      const locationId = Number(req.params.locationId);

      if (!Number.isInteger(locationId) || locationId <= 0) {
        return res.status(400).json({
          message: "Invalid location ID.",
        });
      }

      client = await pool.connect();

      await client.query("BEGIN");

      const result = await client.query(
        `
          UPDATE stop_locations
          SET active = FALSE
          WHERE location_id = $1
          RETURNING location_id
        `,
        [locationId],
      );

      if (result.rowCount === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          message: "Stop location not found.",
        });
      }

      // Remove the location from all assigned routes.
      await client.query(
        `
          DELETE FROM route_stops
          WHERE location_id = $1
        `,
        [locationId],
      );

      await client.query("COMMIT");

      res.json({
        message: "Stop location deactivated successfully.",
      });
    } catch (error) {
      if (client) {
        try {
          await client.query("ROLLBACK");
        } catch (rollbackError) {
          console.error("Rollback error:", rollbackError);
        }
      }

      console.error("Delete stop location error:", error);

      res.status(500).json({
        message: "Failed to delete stop location.",
      });
    } finally {
      if (client) {
        client.release();
      }
    }
  },
);

module.exports = router;
