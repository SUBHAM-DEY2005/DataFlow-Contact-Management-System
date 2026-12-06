
require("dotenv").config();

const express = require("express");
const path = require("path");
const mysql = require("mysql2/promise");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use(express.static(path.join(__dirname, "public")));

app.use(
    "/vendor",
    express.static(path.join(__dirname, "node_modules/bootstrap/dist"))
);

// MySQL connection pool
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10
});

// GET: Fetch all users or search users
app.get("/api/users", async (req, res) => {
    try {
        const search = req.query.search || "";
        const keyword = `%${search}%`;

        const [users] = await pool.execute(
            `SELECT * FROM users
             WHERE name LIKE ?
                OR email LIKE ?
                OR phone LIKE ?
                OR address LIKE ?
             ORDER BY id DESC`,
            [keyword, keyword, keyword, keyword]
        );

        res.json(users);
    } catch (error) {
        console.error("Fetch error:", error);
        res.status(500).json({ error: "Failed to fetch users" });
    }
});

// POST: Add a new user
app.post("/api/users", async (req, res) => {
    try {
        const { name, email, phone, address } = req.body;

        if (!name || !email || !phone || !address) {
            return res.status(400).json({
                error: "All fields are required"
            });
        }

        const [result] = await pool.execute(
            `INSERT INTO users (name, email, phone, address)
             VALUES (?, ?, ?, ?)`,
            [name.trim(), email.trim(), phone.trim(), address.trim()]
        );

        res.status(201).json({
            message: "User added successfully",
            id: result.insertId
        });
    } catch (error) {
        console.error("Insert error:", error);
        res.status(500).json({ error: "Failed to add user" });
    }
});

// PUT: Update an existing user
app.put("/api/users/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, phone, address } = req.body;

        if (!name || !email || !phone || !address) {
            return res.status(400).json({
                error: "All fields are required"
            });
        }

        const [result] = await pool.execute(
            `UPDATE users
             SET name = ?, email = ?, phone = ?, address = ?
             WHERE id = ?`,
            [
                name.trim(),
                email.trim(),
                phone.trim(),
                address.trim(),
                id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: "User not found" });
        }

        res.json({ message: "User updated successfully" });
    } catch (error) {
        console.error("Update error:", error);
        res.status(500).json({ error: "Failed to update user" });
    }
});

// DELETE: Delete a user
app.delete("/api/users/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await pool.execute(
            "DELETE FROM users WHERE id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: "User not found" });
        }

        res.json({ message: "User deleted successfully" });
    } catch (error) {
        console.error("Delete error:", error);
        res.status(500).json({ error: "Failed to delete user" });
    }
});

// Start server after checking MySQL connection
async function startServer() {
    try {
        const connection = await pool.getConnection();

        console.log("MySQL connected successfully!");

        connection.release();

        app.listen(PORT, "127.0.0.1", () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error("MySQL connection failed:", error.message);
        console.log("Check your MySQL Server and .env settings.");
    }
}


startServer();
