export async function up(knex) {
    await knex.schema.createTable("categories", (table) => {
        table.increments("id").primary();
        table.string("title").notNullable().unique();
        table.string("image");
        table.boolean("is_active").notNullable().defaultTo(true);
        table.timestamps(true, true);
    });
}

export async function down(knex) {
    await knex.schema.dropTableIfExists("categories");
}