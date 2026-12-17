const { Pool } = require("pg");

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "busroute",
  password: "Shreejal27.m",
  port: 5432,
});

module.exports = pool;
