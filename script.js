
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Income Tracker Dashboard</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>

    <div class="container">
        <header>
            <div>
                <h1>💰 Income Tracker</h1>
                <p>Manage and monitor your income.</p>
            </div>
            <button id="theme">🌙</button>
        </header>

        <section id="stats" class="stats"></section>

        <section class="card">
            <h2>Add Income</h2>
            <form id="form"></form>
        </section>

        <section class="card">
            <h2>Income Management</h2>

            <div class="filters">
                <input type="search" id="search"
                    placeholder="Search income source...">

                <select id="filterCategory">
                    <option value="">All Categories</option>
                    <option>Salary</option>
                    <option>Freelance</option>
                    <option>Business</option>
                    <option>Gift</option>
                    <option>Other</option>
                </select>

                <select id="sort">
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="high">Highest Amount</option>
                    <option value="low">Lowest Amount</option>
                </select>

                <input type="month" id="filterMonth">
            </div>

            <div class="table-wrapper">
                <table>
                    <thead>
                        <tr>
                            <th>Source</th>
                            <th>Category</th>
                            <th>Date</th>
                            <th>Amount</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody id="body"></tbody>
                </table>
            </div>

            <p id="empty" hidden>No income records found.</p>

            <div class="actions">
                <button id="export">📥 Export CSV</button>
                <button id="clear">🗑 Clear All</button>
            </div>
        </section>

        <section class="card">
            <h2>Income Report</h2>
            <div id="report"></div>
        </section>

        <footer>
            <p>Income Tracker System © 2026</p>
        </footer>
    </div>

    <script src="script.js"></script>
</body>
</html>
