export async function seed(knex) {
    await knex("categories").del();

    await knex("categories").insert([
        { title: "Animal", image: "https://cdn.britannica.com/94/494-050-A674AD3A/Fallow-deer-dama-dama.jpg", is_active: false },
        { title: "Technology", image: "https://www.aiu.edu/wp-content/uploads/2024/07/shutterstock-business-technology.jpg", is_active: true },
        { title: "Historical Figures", image: "https://d1k1989q2ysl57.cloudfront.net/media/historysnob/2024/10/4/1024px-alberteinsteinheadcropped.jpg", is_active: true },
        { title: "Food", image: "https://www.eatright.org/-/media/images/eatright-landing-pages/foodgroupslp_804x482.jpg?as=0&w=967&rev=d0d1ce321d944bbe82024fff81c938e7&hash=E6474C8EFC5BE5F0DA9C32D4A797D10D", is_active: true },
        { title: "Places", image: "https://telegrafi.com/media-library/2019-03-1-68-jpg.jpg?id=57562364&width=1245&height=700&coordinates=0%2C1%2C0%2C1", is_active: true }
    ]);
}