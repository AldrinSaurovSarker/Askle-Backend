export default {
  development: {
    client: "pg",
    connection: {
      host: "127.0.0.1",
      user: "postgres",
      password: "12345678",
      database: "askle"
    },
    migrations: {
      directory: "./migrations"
    },
    seeds: {
      directory: "./seeds",
    },
  }
};