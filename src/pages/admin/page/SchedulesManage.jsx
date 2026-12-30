import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FaPlus,
  FaEdit,
  FaTrash,
  FaTimes,
  FaMapMarkerAlt,
  FaUserTie,
} from "react-icons/fa";
import styles from "./SchedulesManage.module.css";

const API_URL = "http://localhost:5000/api";
const APP_TIMEZONE = "Asia/Kathmandu";

function getDateOnly(value) {
  if (!value) return "";

  const raw = String(value).trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;

  const parsed = new Date(raw);

  if (Number.isNaN(parsed.getTime())) {
    const match = raw.match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : "";
  }

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(parsed);
}

function normalizeCity(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

export default function SchedulesManage() {
  const [schedules, setSchedules] = useState([]);
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [locations, setLocations] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [assignmentsBySchedule, setAssignmentsBySchedule] = useState({});

  const [tripStatuses, setTripStatuses] = useState([]);
  const [tripStatusesLoading, setTripStatusesLoading] = useState(false);
  const [tripStatusesError, setTripStatusesError] = useState("");
  const [tripStatusFilter, setTripStatusFilter] = useState("all");
  const [tripStatusSearch, setTripStatusSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState(null);
  const [scheduleFilter, setScheduleFilter] = useState("upcoming");

  const [form, setForm] = useState({
    bus_id: "",
    route_id: "",
    travel_date: "",
    departure_time: "",
    arrival_time: "",
    fare: "",
  });

  const [showStops, setShowStops] = useState(false);
  const [stopSchedule, setStopSchedule] = useState(null);
  const [pickupPoints, setPickupPoints] = useState([]);
  const [dropoffPoints, setDropoffPoints] = useState([]);
  const [loadingStops, setLoadingStops] = useState(false);
  const [savingStops, setSavingStops] = useState(false);

  const [showDriverModal, setShowDriverModal] = useState(false);
  const [driverSchedule, setDriverSchedule] = useState(null);
  const [selectedDriverId, setSelectedDriverId] = useState("");
  const [driverSaving, setDriverSaving] = useState(false);

  const tableWrapperRef = useRef(null);
  const floatingScrollRef = useRef(null);
  const floatingScrollContentRef = useRef(null);

  const token = localStorage.getItem("token");

  const getHeaders = () => ({
    Authorization: `Bearer ${token}`,
  });

  useEffect(() => {
    const modalOpen = showModal || showStops || showDriverModal;

    if (!modalOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [showModal, showStops, showDriverModal]);

  const fetchTripStatuses = async () => {
    try {
      setTripStatusesLoading(true);
      setTripStatusesError("");

      const response = await fetch(`${API_URL}/admin/trip-status`, {
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load trip statuses.");
      }

      setTripStatuses(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Admin trip status error:", err);
      setTripStatusesError(err.message || "Unable to load trip statuses.");
    } finally {
      setTripStatusesLoading(false);
    }
  };

  useEffect(() => {
    fetchTripStatuses();
  }, []);

  const filteredTripStatuses = tripStatuses.filter((trip) => {
    const status = trip.operation_status || "not_started";

    const matchesStatus =
      tripStatusFilter === "all" || status === tripStatusFilter;

    const search = tripStatusSearch.trim().toLowerCase();

    const searchable = [
      trip.driver_name,
      trip.bus_number,
      trip.origin,
      trip.destination,
      trip.schedule_id,
      trip.username,
    ]
      .join(" ")
      .toLowerCase();

    return matchesStatus && (!search || searchable.includes(search));
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const headers = getHeaders();

      const [
        schedulesResponse,
        busesResponse,
        routesResponse,
        locationsResponse,
        driversResponse,
        assignmentsResponse,
      ] = await Promise.all([
        fetch(`${API_URL}/admin/schedules`, { headers }),
        fetch(`${API_URL}/admin/buses`, { headers }),
        fetch(`${API_URL}/admin/routes`, { headers }),
        fetch(`${API_URL}/stop-locations`, { headers }),
        fetch(`${API_URL}/admin/driver-assignments/drivers`, { headers }),
        fetch(`${API_URL}/admin/driver-assignments`, { headers }),
      ]);

      const schedulesData = await schedulesResponse.json();
      const busesData = await busesResponse.json();
      const routesData = await routesResponse.json();
      const locationsData = await locationsResponse.json();
      const driversData = await driversResponse.json();
      const assignmentsData = await assignmentsResponse.json();

      if (!schedulesResponse.ok) {
        throw new Error(schedulesData.message || "Failed to load schedules.");
      }

      if (!busesResponse.ok) {
        throw new Error(busesData.message || "Failed to load buses.");
      }

      if (!routesResponse.ok) {
        throw new Error(routesData.message || "Failed to load routes.");
      }

      if (!locationsResponse.ok) {
        throw new Error(
          locationsData.message || "Failed to load stop locations.",
        );
      }

      if (!driversResponse.ok) {
        throw new Error(driversData.message || "Failed to load drivers.");
      }

      if (!assignmentsResponse.ok) {
        throw new Error(
          assignmentsData.message || "Failed to load driver assignments.",
        );
      }

      const assignmentsMap = {};

      (Array.isArray(assignmentsData) ? assignmentsData : []).forEach(
        (assignment) => {
          assignmentsMap[String(assignment.schedule_id)] = assignment;
        },
      );

      setSchedules(Array.isArray(schedulesData) ? schedulesData : []);
      setBuses(Array.isArray(busesData) ? busesData : []);
      setRoutes(Array.isArray(routesData) ? routesData : []);
      setLocations(Array.isArray(locationsData) ? locationsData : []);
      setDrivers(Array.isArray(driversData) ? driversData : []);
      setAssignmentsBySchedule(assignmentsMap);

      await fetchTripStatuses();
    } catch (err) {
      console.error("Schedule page error:", err);
      setError(err.message || "Failed to load schedule data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getSelectedRoute = () => {
    if (!stopSchedule) return null;

    return (
      routes.find(
        (route) => String(route.route_id) === String(stopSchedule.route_id),
      ) || null
    );
  };

  const findLocationForPoint = (point) => {
    if (point.location_id) {
      return (
        locations.find(
          (location) =>
            String(location.location_id) === String(point.location_id),
        ) || null
      );
    }

    return (
      locations.find(
        (location) =>
          String(location.name).trim().toLowerCase() ===
            String(point.name || "")
              .trim()
              .toLowerCase() &&
          String(location.address || "")
            .trim()
            .toLowerCase() ===
            String(point.address || "")
              .trim()
              .toLowerCase(),
      ) ||
      locations.find(
        (location) =>
          String(location.name).trim().toLowerCase() ===
          String(point.name || "")
            .trim()
            .toLowerCase(),
      ) ||
      null
    );
  };

  const getLocationsForSelectedRoute = () => {
    if (!stopSchedule) return [];

    const route = getSelectedRoute();

    if (!route) return [];

    const assignedLocations = locations.filter((location) => {
      const assignedRouteIds = Array.isArray(location.route_ids)
        ? location.route_ids.map(Number)
        : [];

      return assignedRouteIds.includes(Number(route.route_id));
    });

    const previouslySelectedLocations = [...pickupPoints, ...dropoffPoints]
      .map((point) => findLocationForPoint(point))
      .filter(Boolean);

    const uniqueLocations = new Map();

    [...assignedLocations, ...previouslySelectedLocations].forEach(
      (location) => {
        uniqueLocations.set(String(location.location_id), location);
      },
    );

    return Array.from(uniqueLocations.values()).sort((a, b) => {
      const cityComparison = String(a.city || "").localeCompare(
        String(b.city || ""),
      );

      if (cityComparison !== 0) return cityComparison;

      return String(a.name || "").localeCompare(String(b.name || ""));
    });
  };

  const getPickupLocations = () => {
    const route = getSelectedRoute();

    if (!route) return [];

    const originCity = normalizeCity(route.origin);

    return getLocationsForSelectedRoute().filter(
      (location) => normalizeCity(location.city) === originCity,
    );
  };

  const getDropoffLocations = () => {
    const route = getSelectedRoute();

    if (!route) return [];

    const destinationCity = normalizeCity(route.destination);

    return getLocationsForSelectedRoute().filter(
      (location) => normalizeCity(location.city) === destinationCity,
    );
  };

  const resetForm = () => {
    setForm({
      bus_id: "",
      route_id: "",
      travel_date: "",
      departure_time: "",
      arrival_time: "",
      fare: "",
    });

    setEditingSchedule(null);
  };

  const openCreateModal = () => {
    setSuccess("");
    setError("");
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (schedule) => {
    setSuccess("");
    setError("");
    setEditingSchedule(schedule);

    setForm({
      bus_id: String(schedule.bus_id || ""),
      route_id: String(schedule.route_id || ""),
      travel_date: getDateOnly(schedule.travel_date),
      departure_time: schedule.departure_time
        ? String(schedule.departure_time).slice(0, 5)
        : "",
      arrival_time: schedule.arrival_time
        ? String(schedule.arrival_time).slice(0, 5)
        : "",
      fare: schedule.fare || "",
    });

    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    resetForm();
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (!form.bus_id) throw new Error("Please select a bus.");
      if (!form.route_id) throw new Error("Please select a route.");
      if (!form.travel_date) throw new Error("Please select a travel date.");
      if (!form.departure_time) {
        throw new Error("Please select a departure time.");
      }
      if (!form.arrival_time) {
        throw new Error("Please select an arrival time.");
      }

      if (!form.fare || Number(form.fare) <= 0) {
        throw new Error("Please enter a valid fare.");
      }

      const url = editingSchedule
        ? `${API_URL}/admin/schedules/${editingSchedule.schedule_id}`
        : `${API_URL}/admin/schedules`;

      const method = editingSchedule ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bus_id: Number(form.bus_id),
          route_id: Number(form.route_id),
          travel_date: form.travel_date,
          departure_time: form.departure_time,
          arrival_time: form.arrival_time,
          fare: Number(form.fare),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save schedule.");
      }

      setSuccess(
        editingSchedule
          ? "Schedule updated successfully."
          : "Schedule created successfully.",
      );

      setShowModal(false);
      resetForm();

      await fetchData();
    } catch (err) {
      console.error("Save schedule error:", err);
      setError(err.message || "Failed to save schedule.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (scheduleId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this schedule?",
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      const response = await fetch(`${API_URL}/admin/schedules/${scheduleId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete schedule.");
      }

      setSuccess("Schedule deleted successfully.");

      await fetchData();
    } catch (err) {
      console.error("Delete schedule error:", err);
      setError(err.message || "Failed to delete schedule.");
    }
  };

  const openStopsManager = async (schedule) => {
    try {
      setError("");
      setSuccess("");
      setStopSchedule(schedule);
      setShowStops(true);
      setLoadingStops(true);

      const response = await fetch(
        `${API_URL}/schedule-stops/${schedule.schedule_id}`,
        {
          headers: getHeaders(),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load schedule stops.");
      }

      setPickupPoints(
        (data.pickupPoints || []).map((point) => {
          const mappedPoint = {
            stop_id: point.stop_id,
            name: point.stop_name || "",
            address: point.address || "",
            time: point.stop_time ? String(point.stop_time).slice(0, 5) : "",
          };

          const matchingLocation = findLocationForPoint(mappedPoint);

          return {
            ...mappedPoint,
            location_id: matchingLocation?.location_id || "",
          };
        }),
      );

      setDropoffPoints(
        (data.dropoffPoints || []).map((point) => {
          const mappedPoint = {
            stop_id: point.stop_id,
            name: point.stop_name || "",
            address: point.address || "",
            time: point.stop_time ? String(point.stop_time).slice(0, 5) : "",
          };

          const matchingLocation = findLocationForPoint(mappedPoint);

          return {
            ...mappedPoint,
            location_id: matchingLocation?.location_id || "",
          };
        }),
      );
    } catch (err) {
      console.error("Load stops error:", err);

      setError(err.message || "Unable to load schedule stops.");

      setShowStops(false);
      setStopSchedule(null);
    } finally {
      setLoadingStops(false);
    }
  };

  const closeStopsManager = () => {
    if (savingStops) return;

    setShowStops(false);
    setStopSchedule(null);
    setPickupPoints([]);
    setDropoffPoints([]);
  };

  const addPickupPoint = () => {
    setPickupPoints((current) => [
      ...current,
      {
        location_id: "",
        name: "",
        address: "",
        time: "",
      },
    ]);
  };

  const addDropoffPoint = () => {
    setDropoffPoints((current) => [
      ...current,
      {
        location_id: "",
        name: "",
        address: "",
        time: "",
      },
    ]);
  };

  const updatePickupPoint = (index, field, value) => {
    setPickupPoints((current) =>
      current.map((point, pointIndex) =>
        pointIndex === index ? { ...point, [field]: value } : point,
      ),
    );
  };

  const updateDropoffPoint = (index, field, value) => {
    setDropoffPoints((current) =>
      current.map((point, pointIndex) =>
        pointIndex === index ? { ...point, [field]: value } : point,
      ),
    );
  };

  const handlePickupLocationChange = (index, locationId) => {
    const location = locations.find(
      (item) => String(item.location_id) === String(locationId),
    );

    if (!location) return;

    setPickupPoints((current) =>
      current.map((point, pointIndex) =>
        pointIndex === index
          ? {
              ...point,
              location_id: location.location_id,
              name: location.name,
              address: location.address || "",
            }
          : point,
      ),
    );
  };

  const handleDropoffLocationChange = (index, locationId) => {
    const location = locations.find(
      (item) => String(item.location_id) === String(locationId),
    );

    if (!location) return;

    setDropoffPoints((current) =>
      current.map((point, pointIndex) =>
        pointIndex === index
          ? {
              ...point,
              location_id: location.location_id,
              name: location.name,
              address: location.address || "",
            }
          : point,
      ),
    );
  };

  const removePickupPoint = (index) => {
    setPickupPoints((current) =>
      current.filter((_, pointIndex) => pointIndex !== index),
    );
  };

  const removeDropoffPoint = (index) => {
    setDropoffPoints((current) =>
      current.filter((_, pointIndex) => pointIndex !== index),
    );
  };

  const saveStops = async () => {
    if (!stopSchedule) return;

    if (pickupPoints.length === 0) {
      window.alert("At least one pickup point is required.");
      return;
    }

    if (dropoffPoints.length === 0) {
      window.alert("At least one drop-off point is required.");
      return;
    }

    const invalidPickup = pickupPoints.some(
      (point) => !point.name.trim() || !point.time,
    );

    if (invalidPickup) {
      window.alert("Every pickup point needs a location and pickup time.");
      return;
    }

    const invalidDropoff = dropoffPoints.some((point) => !point.name.trim());

    if (invalidDropoff) {
      window.alert("Every drop-off point needs a location.");
      return;
    }

    try {
      setSavingStops(true);
      setError("");

      const response = await fetch(
        `${API_URL}/schedule-stops/${stopSchedule.schedule_id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            pickupPoints,
            dropoffPoints,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save schedule stops.");
      }

      setSuccess("Schedule stops saved successfully.");

      closeStopsManager();
    } catch (err) {
      console.error("Save stops error:", err);
      setError(err.message || "Unable to save schedule stops.");
    } finally {
      setSavingStops(false);
    }
  };

  const openDriverModal = (schedule) => {
    setError("");
    setSuccess("");
    setDriverSchedule(schedule);

    const assignment = assignmentsBySchedule[String(schedule.schedule_id)];

    setSelectedDriverId(assignment ? String(assignment.driver_id) : "");
    setShowDriverModal(true);
  };

  const closeDriverModal = () => {
    if (driverSaving) return;

    setShowDriverModal(false);
    setDriverSchedule(null);
    setSelectedDriverId("");
  };

  const fetchDriverData = async () => {
    const headers = getHeaders();

    const [driversResponse, assignmentsResponse] = await Promise.all([
      fetch(`${API_URL}/admin/driver-assignments/drivers`, { headers }),
      fetch(`${API_URL}/admin/driver-assignments`, { headers }),
    ]);

    const driversData = await driversResponse.json();
    const assignmentsData = await assignmentsResponse.json();

    if (!driversResponse.ok) {
      throw new Error(driversData.message || "Failed to load drivers.");
    }

    if (!assignmentsResponse.ok) {
      throw new Error(
        assignmentsData.message || "Failed to load driver assignments.",
      );
    }

    const assignmentsMap = {};

    (Array.isArray(assignmentsData) ? assignmentsData : []).forEach(
      (assignment) => {
        assignmentsMap[String(assignment.schedule_id)] = assignment;
      },
    );

    setDrivers(Array.isArray(driversData) ? driversData : []);
    setAssignmentsBySchedule(assignmentsMap);
  };

  const handleAssignDriver = async () => {
    if (!driverSchedule) return;

    if (!selectedDriverId) {
      setError("Please select a driver.");
      return;
    }

    try {
      setDriverSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch(`${API_URL}/admin/driver-assignments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          schedule_id: Number(driverSchedule.schedule_id),
          driver_id: Number(selectedDriverId),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to assign driver.");
      }

      setSuccess("Driver assigned successfully.");

      await fetchDriverData();

      setShowDriverModal(false);
      setDriverSchedule(null);
      setSelectedDriverId("");
    } catch (err) {
      console.error("Assign driver error:", err);
      setError(err.message || "Failed to assign driver.");
    } finally {
      setDriverSaving(false);
    }
  };

  const handleUnassignDriver = async () => {
    if (!driverSchedule) return;

    const confirmed = window.confirm(
      "Are you sure you want to unassign the driver from this schedule?",
    );

    if (!confirmed) return;

    try {
      setDriverSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/admin/driver-assignments/${driverSchedule.schedule_id}`,
        {
          method: "DELETE",
          headers: getHeaders(),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to unassign driver.");
      }

      setSuccess("Driver unassigned successfully.");

      await fetchDriverData();

      setShowDriverModal(false);
      setDriverSchedule(null);
      setSelectedDriverId("");
    } catch (err) {
      console.error("Unassign driver error:", err);
      setError(err.message || "Failed to unassign driver.");
    } finally {
      setDriverSaving(false);
    }
  };

  const formatTime = (time) => {
    if (!time) return "Not available";

    const [hours, minutes] = String(time).split(":").map(Number);

    if (Number.isNaN(hours) || Number.isNaN(minutes)) {
      return String(time);
    }

    const date = new Date();
    date.setHours(hours, minutes, 0, 0);

    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const formatDate = (date) => {
    const normalized = getDateOnly(date);

    if (!normalized) return "Not set";

    const parsed = new Date(`${normalized}T00:00:00`);

    if (Number.isNaN(parsed.getTime())) return normalized;

    return parsed.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const pickupLocations = getPickupLocations();
  const dropoffLocations = getDropoffLocations();
  const currentRoute = getSelectedRoute();

  const todayDate = getDateOnly(new Date());

  const scheduleCounts = useMemo(() => {
    let upcoming = 0;
    let today = 0;
    let past = 0;

    schedules.forEach((schedule) => {
      const scheduleDate = getDateOnly(schedule.travel_date);

      if (!scheduleDate) return;

      if (scheduleDate === todayDate) {
        today += 1;
      } else if (scheduleDate > todayDate) {
        upcoming += 1;
      } else {
        past += 1;
      }
    });

    return {
      upcoming,
      today,
      past,
      all: schedules.length,
    };
  }, [schedules, todayDate]);

  const filteredSchedules = useMemo(() => {
    const filtered = schedules.filter((schedule) => {
      const scheduleDate = getDateOnly(schedule.travel_date);

      if (scheduleFilter === "all") return true;
      if (!scheduleDate) return false;

      if (scheduleFilter === "upcoming") return scheduleDate > todayDate;
      if (scheduleFilter === "today") return scheduleDate === todayDate;
      if (scheduleFilter === "past") return scheduleDate < todayDate;

      return true;
    });

    return [...filtered].sort((a, b) => {
      const firstDate = getDateOnly(a.travel_date);
      const secondDate = getDateOnly(b.travel_date);

      if (firstDate !== secondDate) {
        if (scheduleFilter === "past") {
          return secondDate.localeCompare(firstDate);
        }

        return firstDate.localeCompare(secondDate);
      }

      const firstTime = String(a.departure_time || "23:59:59");
      const secondTime = String(b.departure_time || "23:59:59");

      return firstTime.localeCompare(secondTime);
    });
  }, [schedules, scheduleFilter, todayDate]);

  useEffect(() => {
    if (loading) return undefined;

    const tableWrapper = tableWrapperRef.current;
    const floatingScroll = floatingScrollRef.current;
    const floatingScrollContent = floatingScrollContentRef.current;

    if (!tableWrapper || !floatingScroll || !floatingScrollContent) {
      return undefined;
    }

    let frameId = null;

    const updateFloatingScroll = () => {
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }

      frameId = requestAnimationFrame(() => {
        const rect = tableWrapper.getBoundingClientRect();

        const hasHorizontalOverflow =
          tableWrapper.scrollWidth > tableWrapper.clientWidth + 1;

        const tableVisible = rect.bottom > 0 && rect.top < window.innerHeight;

        if (!hasHorizontalOverflow || !tableVisible) {
          floatingScroll.style.display = "none";
          return;
        }

        floatingScrollContent.style.width = `${tableWrapper.scrollWidth}px`;

        const left = Math.max(8, rect.left);
        const availableWidth = window.innerWidth - left - 8;
        const width = Math.min(rect.width, availableWidth);

        floatingScroll.style.left = `${left}px`;
        floatingScroll.style.width = `${Math.max(0, width)}px`;
        floatingScroll.style.display = "block";

        floatingScroll.scrollLeft = tableWrapper.scrollLeft;
      });
    };

    const handleTableScroll = () => {
      if (Math.abs(floatingScroll.scrollLeft - tableWrapper.scrollLeft) > 1) {
        floatingScroll.scrollLeft = tableWrapper.scrollLeft;
      }
    };

    const handleFloatingScroll = () => {
      if (Math.abs(floatingScroll.scrollLeft - tableWrapper.scrollLeft) > 1) {
        tableWrapper.scrollLeft = floatingScroll.scrollLeft;
      }
    };

    tableWrapper.addEventListener("scroll", handleTableScroll, {
      passive: true,
    });

    floatingScroll.addEventListener("scroll", handleFloatingScroll, {
      passive: true,
    });

    window.addEventListener("scroll", updateFloatingScroll, {
      passive: true,
    });

    window.addEventListener("resize", updateFloatingScroll);

    const resizeObserver = new ResizeObserver(updateFloatingScroll);

    resizeObserver.observe(tableWrapper);

    const table = tableWrapper.querySelector("table");

    if (table) {
      resizeObserver.observe(table);
    }

    updateFloatingScroll();

    return () => {
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }

      tableWrapper.removeEventListener("scroll", handleTableScroll);
      floatingScroll.removeEventListener("scroll", handleFloatingScroll);

      window.removeEventListener("scroll", updateFloatingScroll);
      window.removeEventListener("resize", updateFloatingScroll);

      resizeObserver.disconnect();
    };
  }, [filteredSchedules, loading]);

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <span className={styles.eyebrow}>BUSROUTE · OPERATIONS</span>
          <h2>Schedules</h2>
          <p>
            Manage bus schedules, travel dates, fares, departure times, arrival
            times, and passenger pickup and drop-off points.
          </p>
        </div>

        <button
          type="button"
          className={styles.addButton}
          onClick={openCreateModal}
        >
          <FaPlus />
          Add Schedule
        </button>
      </div>

      <section className={styles.tripStatusSection}>
        <div className={styles.tripStatusHeader}>
          <div>
            <span className={styles.sectionLabel}>LIVE DRIVER OPERATIONS</span>
            <h3 className={styles.sectionTitle}>Driver Trip Status</h3>
            <p className={styles.sectionDescription}>
              Monitor the status recorded when drivers start or complete their
              assigned trips.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchTripStatuses}
            disabled={tripStatusesLoading}
            className={styles.addButton}
          >
            {tripStatusesLoading ? "Refreshing..." : "Refresh Status"}
          </button>
        </div>

        <div className={styles.tripStatusFilters}>
          <input
            aria-label="Search trip statuses"
            placeholder="Search driver, bus, route..."
            value={tripStatusSearch}
            onChange={(event) => setTripStatusSearch(event.target.value)}
            className={styles.searchInput}
          />

          <select
            aria-label="Filter trip status"
            value={tripStatusFilter}
            onChange={(event) => setTripStatusFilter(event.target.value)}
            className={styles.statusFilter}
          >
            <option value="all">All statuses</option>
            <option value="not_started">Not Started</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        {tripStatusesError && (
          <div className={styles.errorMessage}>{tripStatusesError}</div>
        )}

        {tripStatusesLoading && tripStatuses.length === 0 ? (
          <p className={styles.loadingMessage}>
            Loading driver trip statuses...
          </p>
        ) : filteredTripStatuses.length === 0 ? (
          <p className={styles.emptyMessage}>
            {tripStatuses.length === 0
              ? "No driver assignments found yet."
              : "No trips match your search or status filter."}
          </p>
        ) : (
          <div className={styles.tripStatusTableWrapper}>
            <table className={styles.tripStatusTable}>
              <thead>
                <tr>
                  {[
                    "Travel Date",
                    "Route",
                    "Bus",
                    "Driver",
                    "Trip Status",
                    "Started At",
                    "Completed At",
                  ].map((heading) => (
                    <th key={heading}>{heading}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredTripStatuses.map((trip) => {
                  const status = trip.operation_status || "not_started";

                  const statusLabel =
                    status === "in_progress"
                      ? "In Progress"
                      : status === "completed"
                        ? "Completed"
                        : "Not Started";

                  const statusClass =
                    status === "in_progress"
                      ? styles.inProgress
                      : status === "completed"
                        ? styles.completed
                        : styles.notStarted;

                  const formatTimestamp = (value) =>
                    value
                      ? new Date(value).toLocaleString("en-NP", {
                          timeZone: APP_TIMEZONE,
                          dateStyle: "medium",
                          timeStyle: "short",
                        })
                      : "—";

                  return (
                    <tr key={trip.assignment_id}>
                      <td className={styles.nowrap}>
                        {getDateOnly(trip.travel_date) || "—"}
                      </td>
                      <td className={styles.routeCell}>
                        {trip.origin} → {trip.destination}
                      </td>
                      <td className={styles.nowrap}>
                        {trip.bus_number || "—"}
                      </td>
                      <td className={styles.nowrap}>
                        {trip.driver_name || "—"}
                      </td>
                      <td className={styles.nowrap}>
                        <span
                          className={`${styles.statusBadge} ${statusClass}`}
                        >
                          {statusLabel}
                        </span>
                      </td>
                      <td className={styles.nowrap}>
                        {formatTimestamp(trip.started_at)}
                      </td>
                      <td className={styles.nowrap}>
                        {formatTimestamp(trip.completed_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {error && <div className={styles.errorMessage}>{error}</div>}
      {success && <div className={styles.successMessage}>{success}</div>}

      {showStops && (
        <div
          className={styles.stopsModalOverlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeStopsManager();
            }
          }}
        >
          <div
            className={styles.stopsModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="schedule-stops-title"
          >
            <div className={styles.stopsHeader}>
              <div>
                <span>BUSROUTE · SCHEDULE STOPS</span>
                <h3 id="schedule-stops-title">Manage Schedule Stops</h3>

                {stopSchedule && (
                  <p>
                    <strong>{stopSchedule.origin}</strong>
                    {" → "}
                    <strong>{stopSchedule.destination}</strong>
                    {" · "}
                    {formatDate(stopSchedule.travel_date)}
                    {" · "}
                    {formatTime(stopSchedule.departure_time)}
                  </p>
                )}
              </div>

              <button
                type="button"
                className={styles.closeButton}
                onClick={closeStopsManager}
                disabled={savingStops}
                aria-label="Close stops manager"
              >
                <FaTimes />
              </button>
            </div>

            {loadingStops ? (
              <div className={styles.loadingStops}>
                <div className={styles.loadingSpinner} />
                <span>Loading schedule stops...</span>
              </div>
            ) : (
              <div className={styles.stopsContent}>
                <section className={styles.stopSection}>
                  <div className={styles.stopSectionHeader}>
                    <div>
                      <div className={styles.stopTitle}>
                        <FaMapMarkerAlt />
                        <h4>Pickup Locations</h4>
                      </div>

                      <p>
                        {currentRoute
                          ? `Select pickup locations in ${currentRoute.origin}.`
                          : "Select pickup locations for this route."}
                      </p>
                    </div>

                    <button
                      type="button"
                      className={styles.addStopButton}
                      onClick={addPickupPoint}
                    >
                      <FaPlus />
                      Add Pickup
                    </button>
                  </div>

                  {pickupLocations.length === 0 && (
                    <div className={styles.locationNotice}>
                      {currentRoute
                        ? `No pickup locations found in ${currentRoute.origin} for this route. Check the city assigned to your stop locations.`
                        : "No pickup locations are available for this route."}
                    </div>
                  )}

                  {pickupPoints.length === 0 && (
                    <div className={styles.emptyStops}>
                      No pickup locations added.
                    </div>
                  )}

                  {pickupPoints.map((point, index) => {
                    const selectedLocation = findLocationForPoint(point);

                    const pickupOptions =
                      selectedLocation &&
                      !pickupLocations.some(
                        (location) =>
                          String(location.location_id) ===
                          String(selectedLocation.location_id),
                      )
                        ? [selectedLocation, ...pickupLocations]
                        : pickupLocations;

                    return (
                      <div
                        className={styles.stopRow}
                        key={point.stop_id || `pickup-${index}`}
                      >
                        <div className={styles.stopNumber}>{index + 1}</div>

                        <div className={styles.stopFields}>
                          <div className={styles.inputGroup}>
                            <label>Pickup Location</label>

                            <select
                              value={selectedLocation?.location_id || ""}
                              onChange={(event) =>
                                handlePickupLocationChange(
                                  index,
                                  event.target.value,
                                )
                              }
                            >
                              <option value="">Select pickup location</option>

                              {pickupOptions.map((location) => {
                                const isExistingSelection =
                                  !pickupLocations.some(
                                    (item) =>
                                      String(item.location_id) ===
                                      String(location.location_id),
                                  );

                                return (
                                  <option
                                    key={location.location_id}
                                    value={location.location_id}
                                  >
                                    {location.city
                                      ? `${location.city} — ${location.name}`
                                      : location.name}
                                    {isExistingSelection
                                      ? " (existing selection)"
                                      : ""}
                                  </option>
                                );
                              })}
                            </select>
                          </div>

                          <div className={styles.inputGroup}>
                            <label>Address</label>
                            <input
                              type="text"
                              value={point.address}
                              readOnly
                              placeholder="Location address"
                            />
                          </div>

                          <div className={styles.inputGroup}>
                            <label>Pickup Time</label>
                            <input
                              type="time"
                              value={point.time}
                              onChange={(event) =>
                                updatePickupPoint(
                                  index,
                                  "time",
                                  event.target.value,
                                )
                              }
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          className={styles.removeStopButton}
                          onClick={() => removePickupPoint(index)}
                          title="Remove pickup"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    );
                  })}
                </section>

                <section className={styles.stopSection}>
                  <div className={styles.stopSectionHeader}>
                    <div>
                      <div className={styles.stopTitle}>
                        <FaMapMarkerAlt />
                        <h4>Drop-off Locations</h4>
                      </div>

                      <p>
                        {currentRoute
                          ? `Select drop-off locations in ${currentRoute.destination}.`
                          : "Select drop-off locations for this route."}
                      </p>
                    </div>

                    <button
                      type="button"
                      className={styles.addStopButton}
                      onClick={addDropoffPoint}
                    >
                      <FaPlus />
                      Add Drop-off
                    </button>
                  </div>

                  {dropoffLocations.length === 0 && (
                    <div className={styles.locationNotice}>
                      {currentRoute
                        ? `No drop-off locations found in ${currentRoute.destination} for this route. Check the city assigned to your stop locations.`
                        : "No drop-off locations are available for this route."}
                    </div>
                  )}

                  {dropoffPoints.length === 0 && (
                    <div className={styles.emptyStops}>
                      No drop-off locations added.
                    </div>
                  )}

                  {dropoffPoints.map((point, index) => {
                    const selectedLocation = findLocationForPoint(point);

                    const dropoffOptions =
                      selectedLocation &&
                      !dropoffLocations.some(
                        (location) =>
                          String(location.location_id) ===
                          String(selectedLocation.location_id),
                      )
                        ? [selectedLocation, ...dropoffLocations]
                        : dropoffLocations;

                    return (
                      <div
                        className={styles.stopRow}
                        key={point.stop_id || `dropoff-${index}`}
                      >
                        <div className={styles.stopNumber}>{index + 1}</div>

                        <div className={styles.stopFields}>
                          <div className={styles.inputGroup}>
                            <label>Drop-off Location</label>

                            <select
                              value={selectedLocation?.location_id || ""}
                              onChange={(event) =>
                                handleDropoffLocationChange(
                                  index,
                                  event.target.value,
                                )
                              }
                            >
                              <option value="">Select drop-off location</option>

                              {dropoffOptions.map((location) => {
                                const isExistingSelection =
                                  !dropoffLocations.some(
                                    (item) =>
                                      String(item.location_id) ===
                                      String(location.location_id),
                                  );

                                return (
                                  <option
                                    key={location.location_id}
                                    value={location.location_id}
                                  >
                                    {location.city
                                      ? `${location.city} — ${location.name}`
                                      : location.name}
                                    {isExistingSelection
                                      ? " (existing selection)"
                                      : ""}
                                  </option>
                                );
                              })}
                            </select>
                          </div>

                          <div className={styles.inputGroup}>
                            <label>Address</label>
                            <input
                              type="text"
                              value={point.address}
                              readOnly
                              placeholder="Location address"
                            />
                          </div>

                          <div className={styles.inputGroup}>
                            <label>Drop-off Time</label>
                            <input
                              type="time"
                              value={point.time || ""}
                              onChange={(event) =>
                                updateDropoffPoint(
                                  index,
                                  "time",
                                  event.target.value,
                                )
                              }
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          className={styles.removeStopButton}
                          onClick={() => removeDropoffPoint(index)}
                          title="Remove drop-off"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    );
                  })}
                </section>

                <div className={styles.stopsActions}>
                  <button
                    type="button"
                    className={styles.cancelButton}
                    onClick={closeStopsManager}
                    disabled={savingStops}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    className={styles.saveStopsButton}
                    onClick={saveStops}
                    disabled={savingStops}
                  >
                    {savingStops ? "Saving Stops..." : "Save Stops"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h3>Schedules</h3>
            <p>{filteredSchedules.length} schedule(s) shown</p>
          </div>
        </div>

        <div className={styles.filterBar}>
          <button
            type="button"
            className={
              scheduleFilter === "upcoming"
                ? styles.filterActive
                : styles.filterButton
            }
            onClick={() => setScheduleFilter("upcoming")}
          >
            Upcoming <span>{scheduleCounts.upcoming}</span>
          </button>

          <button
            type="button"
            className={
              scheduleFilter === "today"
                ? styles.filterActive
                : styles.filterButton
            }
            onClick={() => setScheduleFilter("today")}
          >
            Today <span>{scheduleCounts.today}</span>
          </button>

          <button
            type="button"
            className={
              scheduleFilter === "past"
                ? styles.filterActive
                : styles.filterButton
            }
            onClick={() => setScheduleFilter("past")}
          >
            Past <span>{scheduleCounts.past}</span>
          </button>

          <button
            type="button"
            className={
              scheduleFilter === "all"
                ? styles.filterActive
                : styles.filterButton
            }
            onClick={() => setScheduleFilter("all")}
          >
            All <span>{scheduleCounts.all}</span>
          </button>
        </div>

        {loading ? (
          <div className={styles.emptyState}>Loading schedules...</div>
        ) : filteredSchedules.length === 0 ? (
          <div className={styles.emptyState}>
            {scheduleFilter === "upcoming" && "No upcoming schedules found."}
            {scheduleFilter === "today" &&
              "No schedules are scheduled for today."}
            {scheduleFilter === "past" && "No past schedules found."}
            {scheduleFilter === "all" && "No schedules found."}
          </div>
        ) : (
          <div ref={tableWrapperRef} className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Bus</th>
                  <th>Route</th>
                  <th>Date</th>
                  <th>Departure</th>
                  <th>Arrival</th>
                  <th>Fare</th>
                  <th>Driver</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredSchedules.map((schedule) => {
                  const assignment =
                    assignmentsBySchedule[String(schedule.schedule_id)];

                  return (
                    <tr key={schedule.schedule_id}>
                      <td>
                        <span className={styles.scheduleId}>
                          #{schedule.schedule_id}
                        </span>
                      </td>

                      <td>
                        <strong>{schedule.bus_number}</strong>
                        <span className={styles.subText}>
                          {schedule.bus_type}
                        </span>
                      </td>

                      <td>
                        <strong>
                          {schedule.origin} → {schedule.destination}
                        </strong>
                      </td>

                      <td>{formatDate(schedule.travel_date)}</td>
                      <td>{formatTime(schedule.departure_time)}</td>
                      <td>{formatTime(schedule.arrival_time)}</td>

                      <td>
                        <strong className={styles.fare}>
                          NPR {Number(schedule.fare || 0).toLocaleString()}
                        </strong>
                      </td>

                      <td>
                        {assignment ? (
                          <div>
                            <strong>
                              {assignment.first_name} {assignment.last_name}
                            </strong>
                            <span className={styles.subText}>
                              {assignment.username}
                            </span>
                          </div>
                        ) : (
                          <span className={styles.subText}>Unassigned</span>
                        )}
                      </td>

                      <td>
                        <div className={styles.actions}>
                          <button
                            type="button"
                            className={styles.stopsButton}
                            onClick={() => openDriverModal(schedule)}
                          >
                            <FaUserTie />
                            <span>
                              {assignment ? "Driver" : "Assign Driver"}
                            </span>
                          </button>

                          <button
                            type="button"
                            className={styles.stopsButton}
                            onClick={() => openStopsManager(schedule)}
                          >
                            <FaMapMarkerAlt />
                            <span>Stops</span>
                          </button>

                          <button
                            type="button"
                            className={styles.editButton}
                            onClick={() => openEditModal(schedule)}
                            aria-label="Edit schedule"
                          >
                            <FaEdit />
                          </button>

                          <button
                            type="button"
                            className={styles.removeScheduleButton}
                            onClick={() => handleDelete(schedule.schedule_id)}
                            aria-label={`Remove schedule ${schedule.schedule_id}`}
                            title="Remove schedule"
                          >
                            <FaTrash />
                            <span>Remove</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {filteredSchedules.length > 0 && (
        <div
          ref={floatingScrollRef}
          className={styles.floatingHorizontalScroll}
          aria-label="Schedule table horizontal scroll"
        >
          <div
            ref={floatingScrollContentRef}
            className={styles.floatingHorizontalScrollContent}
          />
        </div>
      )}

      {showDriverModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <div>
                <span className={styles.modalEyebrow}>BUSROUTE · DRIVER</span>
                <h3>Driver Assignment</h3>

                {driverSchedule && (
                  <p>
                    <strong>
                      {driverSchedule.origin} → {driverSchedule.destination}
                    </strong>
                    {" · "}
                    {formatDate(driverSchedule.travel_date)}
                    {" · "}
                    {formatTime(driverSchedule.departure_time)}
                  </p>
                )}
              </div>

              <button
                type="button"
                className={styles.closeButton}
                onClick={closeDriverModal}
                disabled={driverSaving}
                aria-label="Close driver assignment modal"
              >
                <FaTimes />
              </button>
            </div>

            {driverSchedule &&
            assignmentsBySchedule[String(driverSchedule.schedule_id)] ? (
              <div className={styles.form}>
                <div className={styles.formGroup}>
                  <label>Assigned Driver</label>

                  <div>
                    <strong>
                      {
                        assignmentsBySchedule[
                          String(driverSchedule.schedule_id)
                        ].first_name
                      }{" "}
                      {
                        assignmentsBySchedule[
                          String(driverSchedule.schedule_id)
                        ].last_name
                      }
                    </strong>

                    <span className={styles.subText}>
                      {
                        assignmentsBySchedule[
                          String(driverSchedule.schedule_id)
                        ].username
                      }{" "}
                      ·{" "}
                      {
                        assignmentsBySchedule[
                          String(driverSchedule.schedule_id)
                        ].mobile
                      }
                    </span>
                  </div>
                </div>

                <div className={styles.formActions}>
                  <button
                    type="button"
                    className={styles.cancelButton}
                    onClick={closeDriverModal}
                    disabled={driverSaving}
                  >
                    Close
                  </button>

                  <button
                    type="button"
                    className={styles.unassignDriverButton}
                    onClick={handleUnassignDriver}
                    disabled={driverSaving}
                  >
                    {driverSaving ? "Unassigning..." : "Unassign Driver"}
                  </button>
                </div>
              </div>
            ) : (
              <div className={styles.form}>
                <div className={styles.formGroup}>
                  <label htmlFor="driver_id">Driver</label>

                  <select
                    id="driver_id"
                    value={selectedDriverId}
                    onChange={(event) =>
                      setSelectedDriverId(event.target.value)
                    }
                    disabled={driverSaving}
                  >
                    <option value="">Select driver</option>

                    {drivers.map((driver) => (
                      <option key={driver.user_id} value={driver.user_id}>
                        {driver.first_name} {driver.last_name} ·{" "}
                        {driver.username}
                      </option>
                    ))}
                  </select>

                  {drivers.length === 0 && (
                    <span className={styles.subText}>
                      No active drivers available.
                    </span>
                  )}
                </div>

                <div className={styles.formActions}>
                  <button
                    type="button"
                    className={styles.cancelButton}
                    onClick={closeDriverModal}
                    disabled={driverSaving}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    className={styles.saveButton}
                    onClick={handleAssignDriver}
                    disabled={driverSaving || !selectedDriverId}
                  >
                    {driverSaving ? "Assigning..." : "Assign Driver"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {showModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <div>
                <span className={styles.modalEyebrow}>BUSROUTE · SCHEDULE</span>
                <h3>{editingSchedule ? "Edit Schedule" : "Add Schedule"}</h3>
                <p>
                  {editingSchedule
                    ? "Update the schedule information."
                    : "Create a new bus schedule."}
                </p>
              </div>

              <button
                type="button"
                className={styles.closeButton}
                onClick={closeModal}
                disabled={saving}
                aria-label="Close schedule modal"
              >
                <FaTimes />
              </button>
            </div>

            <form className={styles.form} onSubmit={handleSubmit}>
              <div className={styles.formGroup}>
                <label htmlFor="bus_id">Bus</label>

                <select
                  id="bus_id"
                  name="bus_id"
                  value={form.bus_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select bus</option>

                  {buses.map((bus) => (
                    <option key={bus.bus_id} value={bus.bus_id}>
                      {bus.bus_number}
                      {bus.bus_type ? ` - ${bus.bus_type}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="route_id">Route</label>

                <select
                  id="route_id"
                  name="route_id"
                  value={form.route_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select route</option>

                  {routes.map((route) => (
                    <option key={route.route_id} value={route.route_id}>
                      {route.origin} → {route.destination}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="travel_date">Travel Date</label>

                <input
                  id="travel_date"
                  name="travel_date"
                  type="date"
                  value={form.travel_date}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label htmlFor="departure_time">Departure Time</label>

                  <input
                    id="departure_time"
                    name="departure_time"
                    type="time"
                    value={form.departure_time}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="arrival_time">Arrival Time</label>

                  <input
                    id="arrival_time"
                    name="arrival_time"
                    type="time"
                    value={form.arrival_time}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="fare">Fare (NPR)</label>

                <input
                  id="fare"
                  name="fare"
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="Enter fare"
                  value={form.fare}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.saveButton}
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingSchedule
                      ? "Update Schedule"
                      : "Create Schedule"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
