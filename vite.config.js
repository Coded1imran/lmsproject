import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      external: [/^https:\/\/www\.gstatic\.com\/firebasejs\//],
      input: {
        main: "index.html",
        about: "about.html",
        solutions: "solutions.html",
        projects: "projects.html",
        news: "news.html",
        training: "training.html",
        contact: "contact.html",
        auth: "auth.html",
        dashboard: "dashboard.html",
        admin: "admin.html",
      },
    },
  },
});
