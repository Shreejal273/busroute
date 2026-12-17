const express = require("express");
const pool = require("../config/database");

const router = express.Router();

// GET /api/route-cities
// Return unique cities from the routes table.
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      WITH all_cities AS (
        SELECT BTRIM(origin) AS city
        FROM routes
        WHERE origin IS NOT NULL AND BTRIM(origin) <> ''

        UNION ALL

        SELECT BTRIM(destination) AS city
        FROM routes
        WHERE destination IS NOT NULL AND BTRIM(destination) <> ''
      )
      SELECT
        INITCAP(LOWER(city)) AS city
      FROM all_cities
      GROUP BY LOWER(city)
      ORDER BY INITCAP(LOWER(city)) ASC
    `);

    res.json(result.rows.map((row) => row.city));
  } catch (error) {
    console.error("Error fetching route cities:", error);

    res.status(500).json({
      message: "Failed to fetch route cities.",
    });
  }
});

module.exports = router;
