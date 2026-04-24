# Node Hierarchy Explorer — BFHL API Project

A full-stack application built for the SRM Full Stack Engineering Challenge (Round 1) that processes node relationships and visualizes hierarchical structures, cycles, and data insights.

---

## Live Demo

* Frontend (UI): https://deluxe-sable-aebe80.netlify.app/
* Backend API: https://srm-bfhl-api.onrender.com/

---

## Project Overview

The Node Hierarchy Explorer accepts a list of node relationships (edges) in the form:

```
A->B
```

It then:

* Builds hierarchical tree structures
* Detects cycles in graphs
* Identifies invalid inputs and duplicate edges
* Calculates depth of trees
* Provides a structured JSON response

---

## Tech Stack

### Frontend
<img width="1918" height="862" alt="image" src="https://github.com/user-attachments/assets/9e68cf3b-11aa-4fd2-adfb-da6da29df2cf" />

* HTML, CSS, JavaScript
* Fetch API for backend communication
* Responsive UI with interactive visualization

### Backend

* Node.js
* Express.js
* CORS-enabled REST API
* Deployed on Render

---

## Features

* Parse and validate node edges
* Build multiple independent hierarchies
* Detect cyclic graphs
* Identify invalid entries
* Detect duplicate edges
* Summary analytics:

  * Total trees
  * Total cycles
  * Deepest hierarchy root
* UI visualization of tree structures

---

## API Usage

### Endpoint

```
POST /bfhl
```

### Request Body

```json
{
  "data": ["A->B", "A->C", "B->D"]
}
```

### Response Example

```json
{
  "user_id": "SarveshKumar_11042005",
  "email_id": "sk6476@srmist.edu.in",
  "college_roll_number": "RA2311003010053",
  "hierarchies": [
    {
      "root": "A",
      "tree": {
        "A": {
          "B": {
            "D": {}
          },
          "C": {}
        }
      },
      "depth": 3
    }
  ],
  "invalid_entries": [],
  "duplicate_edges": [],
  "summary": {
    "total_trees": 1,
    "total_cycles": 0,
    "largest_tree_root": "A"
  }
}
```

---

## How to Run Locally

### 1. Clone Repository

```
git clone <your-repo-url>
cd srm-bfhl
```

### 2. Backend Setup

```
cd backend
npm install
npm start
```

Server runs on:

```
http://localhost:3001
```

---

### 3. Frontend Setup

Open using Live Server (recommended):

* Right-click `index.html`
* Click "Open with Live Server"

OR

```
npx serve .
```

---

## Important Notes

* Input must be in format: `X->Y` (uppercase letters only)
* Do not include quotes (for example: "A->B" is invalid)
* Render free tier may take a few seconds on first request (cold start)

---

## Author

* Name: Sarvesh Kumar
* Roll No: RA2311003010053
* Email: sk6476@srmist.edu.in

---

## License

This project is created for educational and evaluation purposes
