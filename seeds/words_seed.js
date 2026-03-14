const j = (v) => JSON.stringify(v);

export async function seed(knex) {
    await knex("words").del();

    await knex("words").insert([
        {
            word: "Elephant",
            category_id: 1,
            subcategory: "Mammal",
            difficulty: 1,

            attributes: j({
                type: "animal",
                class: "mammal",
                size: "very large",
                habitat: ["land"],
                diet: "herbivore",
                color: ["gray"],
                features: ["trunk", "tusks"],
                locations: ["Africa", "Asia"]
            }),

            synonyms: j(["African elephant", "Asian elephant"]),

            hints: j([
                "It is the largest land animal.",
                "It has a long trunk.",
                "It is often gray."
            ])
        },

        {
            word: "Napoleon Bonaparte",
            category_id: 3,
            subcategory: "Historical Figure",
            difficulty: 2,

            attributes: j({
                type: "person",
                occupation: ["military leader", "emperor", "politician"],
                nationality: "French",
                era: "late 18th century to early 19th century",
                born: 1769,
                died: 1821,
                notable_roles: [
                    "Emperor of the French",
                    "French military general"
                ],
                associated_places: [
                    "France",
                    "Corsica",
                    "Europe"
                ],
                notable_events: [
                    "Napoleonic Wars",
                    "Battle of Waterloo"
                ]
            }),

            synonyms: j([
                "Napoleon",
                "Emperor Napoleon",
                "Napoleon I"
            ]),

            hints: j([
                "He was a famous French military leader.",
                "He became Emperor of France.",
                "He was defeated at the Battle of Waterloo."
            ])
        },

        {
            word: "Tiger",
            category_id: 1,
            subcategory: "Mammal",
            difficulty: 2,

            attributes: j({
                type: "animal",
                class: "mammal",
                size: "large",
                habitat: ["forest", "grassland"],
                diet: "carnivore",
                color: ["orange", "black"],
                features: ["stripes"],
                locations: ["Asia"]
            }),

            synonyms: j(["Bengal tiger"]),

            hints: j([
                "It is a big cat.",
                "It has black stripes.",
                "It is a strong predator."
            ])
        },

        {
            word: "Eiffel Tower",
            category_id: 5,
            difficulty: 1,

            attributes: j({
                type: "landmark",
                structure: "tower",
                material: "iron",
                height: "very tall",
                location: {
                    city: "Paris",
                    country: "France"
                },
                built: 1889
            }),

            synonyms: j([]),

            hints: j([
                "It is a famous landmark in Paris.",
                "It was built in the 19th century.",
                "It is made of iron."
            ])
        },

        {
            word: "Pizza",
            category_id: 4,
            difficulty: 1,

            attributes: j({
                type: "food",
                cuisine: "Italian",
                shape: "round",
                cooking: "baked",
                ingredients: ["dough", "cheese", "tomato sauce"],
                serving: "slices"
            }),

            synonyms: j([]),

            hints: j([
                "It is a popular Italian dish.",
                "It often has cheese and tomato sauce.",
                "It is usually served in slices."
            ])
        }
    ]);
}