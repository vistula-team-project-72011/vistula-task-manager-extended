# Advanced Task Manager & Team Collaboration

A web-based task management application developed for the Practical Assignment at Vistula University. This project extends the baseline Task Manager with a relational PostgreSQL database in Supabase, REST API integration, filtering, statistics, and collaborative GitHub Pull Request workflows.

## 🚀 Live Demo

**[View the Live Application](https://vistula-team-project-72011.github.io/vistula-task-manager-extended/)**

*(Deployed via GitHub Pages)*

## 🔗 Collaboration Verification

The following merged Pull Requests fulfill the team collaboration requirement:

* **My contribution to partner:** *[Link to be added after PR merge]*
* **Partner's contribution to my repository:** *[Link to be added after PR merge]*

## ✨ Features

* **Task Management:** Create, read, update, and delete tasks dynamically using JavaScript and the Supabase REST API.
* **Relational Data Model:** Connects tasks with related database tables using PostgreSQL foreign keys.
* **Filtering & Statistics:** Filter tasks dynamically and calculate real-time task statistics in the browser.
* **Team Collaboration:** Dedicated contributor integration (`contribution.html` and `contribution.json`) alongside structured GitHub Pull Request workflows.

## 🛠️ Technologies & Tools

* **Frontend:** HTML5, CSS3, JavaScript (Vanilla / ES6+)
* **Database & API:** Supabase (PostgreSQL & REST API)
* **Version Control:** Git, GitHub (Feature Branches & Pull Requests)
* **Deployment:** GitHub Pages
* **Development Environment:** Visual Studio Code, Git Bash

## 📁 Repository Structure

* `index.html` – The main entry point for the Task Manager interface.
* `app.js` – Contains the application logic for managing tasks, querying Supabase, filtering, and computing statistics.
* `config.json` – Configuration data for the Supabase URL and publishable API key.
* `contribution.html` – The team contribution page featuring dynamic JavaScript fetch logic.
* `contribution.json` – A static resource containing contributor details.

## 🔄 Collaboration Workflow

1. **Forking:** Collaborators fork this repository (`vistula-task-manager-extended`).
2. **Feature Branches:** Changes are developed on dedicated feature branches (e.g., `feature/team-contribution`).
3. **Pull Requests:** Modifications are submitted via Pull Requests targeting the `main` branch.
4. **Review & Merge:** The repository owner reviews and merges incoming Pull Requests into `main`.