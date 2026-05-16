# PortfolioHub — Full-Stack Portfolio Platform

A modern, professional portfolio platform built with **Flask**, **MySQL**, and **Vanilla JS**. Students, developers, and creatives can create stunning public portfolios to showcase their achievements, projects, and skills.

---

## Features

| Feature | Description |
|---|---|
| **User Authentication** | Register, login, logout with hashed passwords |
| **Profile Management** | Photo upload, bio, contact info, social links |
| **Achievements** | Add, edit, delete with images, dates, and categories |
| **Projects** | Showcase work with images, GitHub & live links, tech stack |
| **Skills** | Animated progress bars with proficiency percentages |
| **Public Portfolio** | Unique URL at `/portfolio/<username>` |
| **Dashboard** | Sidebar navigation, stats cards, recent activity |
| **Dark Mode** | Persistent dark/light theme toggle |
| **PDF Export** | One-click portfolio download as formatted PDF |
| **Search & Filter** | Filter achievements by category and keyword |
| **Animated Counters** | Smooth number animations on scroll |
| **Responsive Design** | Mobile-first, works on all screen sizes |
| **Glassmorphism UI** | Modern design with blur effects and gradients |

---

## Folder Structure

```
portfolio_platform/
├── app.py                  # Flask application (all routes & API)
├── database.sql            # MySQL schema (run once to set up)
├── requirements.txt        # Python dependencies
├── README.md               # This file
│
├── templates/              # Jinja2 HTML templates
│   ├── base.html           # Base layout (extended by all pages)
│   ├── index.html          # Landing page
│   ├── login.html          # Login page
│   ├── register.html       # Registration page
│   ├── dashboard.html      # User dashboard (all sections)
│   ├── portfolio.html      # Public portfolio page
│   └── 404.html            # 404 error page
│
├── static/
│   ├── css/
│   │   └── style.css       # All styles (glassmorphism, dark mode, responsive)
│   ├── js/
│   │   └── script.js       # All JavaScript (AJAX, animations, dark mode)
│   └── uploads/            # User-uploaded files (auto-created)
│       ├── profiles/       # Profile pictures
│       ├── achievements/   # Achievement images
│       └── projects/       # Project screenshots
│
└── instance/               # Flask instance folder
```

---

## Prerequisites

- **Python 3.8+**
- **MySQL 5.7+** or **MariaDB 10.3+**
- **pip** (Python package manager)

---

## Step-by-Step Setup

### 1. Clone / Download the Project

```bash
# If using git
git clone <your-repo-url>
cd portfolio_platform

# Or extract the ZIP and navigate to the folder
cd portfolio_platform
```

### 2. Create a Python Virtual Environment (Recommended)

```bash
python3 -m venv venv

# Activate on Linux/macOS
source venv/bin/activate

# Activate on Windows
venv\Scripts\activate
```

### 3. Install Python Dependencies

```bash
pip install -r requirements.txt
```

**requirements.txt includes:**
```
Flask==3.0.3
Werkzeug==3.0.3
PyMySQL
Pillow==10.3.0
python-dotenv==1.0.1
reportlab==4.2.2
```

> **Note:** The project uses `PyMySQL` (pure Python, no system libs needed).
> If you prefer `mysqlclient` for better performance, install it separately and update the import in `app.py`.

### 4. MySQL Database Setup

#### Option A — MySQL CLI

```bash
# Log in to MySQL
mysql -u root -p

# Run the schema file
source /path/to/portfolio_platform/database.sql;

# Verify tables were created
USE portfolio_db;
SHOW TABLES;
```

Expected output:
```
+------------------------+
| Tables_in_portfolio_db |
+------------------------+
| achievements           |
| projects               |
| skills                 |
| users                  |
+------------------------+
```

#### Option B — MySQL Workbench

1. Open MySQL Workbench
2. Connect to your server
3. Go to **File → Run SQL Script**
4. Select `database.sql` and execute

### 5. Configure Database Connection

Edit the `DB_CONFIG` section in `app.py`:

```python
DB_CONFIG = {
    'host':   'localhost',       # Your MySQL host
    'user':   'root',            # Your MySQL username
    'passwd': 'your_password',   # Your MySQL password
    'db':     'portfolio_db',    # Database name (from schema)
    'charset': 'utf8mb4',
}
```

**Or use environment variables (recommended for production):**

```bash
export DB_HOST=localhost
export DB_USER=root
export DB_PASS=your_password
export DB_NAME=portfolio_db
export SECRET_KEY=your-super-secret-key
```

### 6. Run the Application

```bash
# Development mode
python app.py

# Or using Flask CLI
flask --app app run --debug
```

The server starts at: **http://localhost:5000**

---

## API Routes Reference

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/` | No | Landing page |
| GET/POST | `/register` | No | User registration |
| GET/POST | `/login` | No | User login |
| GET | `/logout` | Yes | Logout |
| GET | `/dashboard` | Yes | Main dashboard |
| GET/POST | `/profile/edit` | Yes | Edit profile |
| GET | `/portfolio/<username>` | No | Public portfolio |
| GET | `/portfolio/<username>/pdf` | No | Download PDF |
| GET | `/api/achievements` | Yes | List achievements (supports `?q=` and `?category=`) |
| POST | `/api/achievements` | Yes | Add achievement |
| GET | `/api/achievements/<id>` | Yes | Get single achievement |
| PUT | `/api/achievements/<id>` | Yes | Edit achievement |
| DELETE | `/api/achievements/<id>` | Yes | Delete achievement |
| GET | `/api/projects` | Yes | List projects |
| POST | `/api/projects` | Yes | Add project |
| DELETE | `/api/projects/<id>` | Yes | Delete project |
| GET | `/api/skills` | Yes | List skills |
| POST | `/api/skills` | Yes | Add skill |
| DELETE | `/api/skills/<id>` | Yes | Delete skill |

---

## Security Features

- **Password Hashing** — Werkzeug's `generate_password_hash` (PBKDF2-SHA256)
- **Session Management** — Flask server-side sessions
- **Route Protection** — `@login_required` decorator on all private routes
- **File Validation** — Only allowed image types (png, jpg, jpeg, gif, webp)
- **File Size Limit** — 16 MB maximum upload size
- **SQL Injection Prevention** — Parameterized queries throughout
- **CSRF** — Forms use POST with session validation

---

## Customization

### Change the App Name / Branding

Search and replace `PortfolioHub` in all HTML templates.

### Change Color Theme

Edit CSS variables in `static/css/style.css`:

```css
:root {
  --primary:       #6C63FF;   /* Main brand color */
  --primary-dark:  #4f46e5;   /* Darker variant */
  --secondary:     #f5576c;   /* Accent color */
}
```

### Add More Achievement Categories

In `dashboard.html` and `portfolio.html`, find the `<select name="category">` elements and add new `<option>` values.

### Production Deployment

For production, use **Gunicorn** + **Nginx**:

```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:8000 app:app
```

Set a strong `SECRET_KEY` environment variable and disable debug mode.

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `Can't connect to MySQL` | Check DB_CONFIG credentials and ensure MySQL is running |
| `Module not found` | Run `pip install -r requirements.txt` inside your virtualenv |
| `Upload not working` | Ensure `static/uploads/` subdirectories exist and are writable |
| `PDF export fails` | Ensure `reportlab` is installed: `pip install reportlab` |
| `500 error on login` | Check MySQL connection and that `portfolio_db` database exists |

---

## License

MIT License — Free to use, modify, and distribute.

---

*Built with Flask, MySQL, and ❤️ for creators.*
