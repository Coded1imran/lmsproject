import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: "index.html",
        about: "about.html",
        solutions: "solutions.html",
        news: "news.html",
        contact: "contact.html",
        auth: "auth.html",
        dashboard: "dashboard.html",
      },
    },
  },
});
