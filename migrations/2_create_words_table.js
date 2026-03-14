export async function up(knex) {
    await knex.schema.createTable("words", (table) => {
        table.increments("id").primary();
        table.string("word").notNullable();

        table
            .integer("category_id")
            .unsigned()
            .notNullable()
            .references("id")
            .inTable("categories")
            .onDelete("CASCADE");

        table.string("subcategory");

        table.jsonb("attributes");
        table.jsonb("synonyms");
        table.jsonb("hints");
        table.integer("difficulty");

        table.timestamps(true, true);

        table.index("category_id");
    });
}

export async function down(knex) {
    await knex.schema.dropTableIfExists("words");
}