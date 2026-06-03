const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise")

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
    host: process.env.MYSQLHOST,
    port: process.env.MYSQLPORT,
    user: process.env.MYSQLUSER,
    password: process.env.MYSQLPASSWORD,
    database: process.env.MYSQLDATABASE,
    waitForConnection: true,
    connectionLimit: 10,
});

async function initDB(){
    await pool.query(
        `CREATE TABLE todos(
            id INT AUTO_INCREMENT PRIMARY KEY,
            text TEXT NOT NULL,
            done BOOLEAN NOT NULL
        )`
    );
    console.log("Table ready ✅");
}

initDB()

app.get("/api/todos", async (req, res) => {
    const [rows] = await pool.query("SELECT * FROM todos");
    res.json(rows);
});

app.post("/api/todos", async (req, res) => {
    const { text } = req.body;
    if (!text || text.trim() === "") {
        return res.status(400).json({ error: "Text is required" });
    }

    const [result] = await pool.query("INSERT INTO todos (text) VALUES (?)", [text.trim()]);
    const [rows] = await pool.query("SELECT * FROM todos WHERE id = ?", [result.insertId]);
    res.status(201).json(rows[0]);
});

app.patch("/api/todos/:id", async (req, res) => {
    const { id } = req.params;
    const [check] = await pool.query("SELECT * FROM todos WHERE id = ?", [id]);
    if (check.length === 0) {
        return res.status(404).json({ error: "Not found" });
    }
    await pool.query("UPDATE todos SET done = NOT done WHERE id = ?", [id]);
    const [rows] = await pool.query("SELECT * FROM todos WHERE id = ?", [id]);
    res.json(rows[0]);
});

app.delete("/api/todos/:id", async (req, res) => {
    const id = req.params.id;
    const [check] = await pool.query("SELECT * FROM todos WHERE id = ?", [id]);
    if (check.length === 0) {
        return res.status(404).json({ error: "Not found" });
    }
    await pool.query("DELETE FROM todos WHERE id = ?", [id]);
    res.status(204).send();
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});