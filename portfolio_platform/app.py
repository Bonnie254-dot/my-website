"""
Portfolio Platform - Flask Backend
===================================
Full-stack portfolio application with user authentication,
profile management, achievements, projects, and skills.
"""

import os
import json
import uuid
from datetime import datetime
from functools import wraps

from flask import (
    Flask, render_template, request, redirect, url_for,
    session, flash, jsonify, send_from_directory
)
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
import pymysql as MySQLdb
import pymysql.cursors

# ─────────────────────────────────────────────
# App Configuration
# ─────────────────────────────────────────────
app = Flask(__name__)
app.secret_key = os.environ.get('SECRET_KEY', 'portfolio-secret-key-change-in-production')

# Upload settings
UPLOAD_FOLDER   = os.path.join(app.root_path, 'static', 'uploads')
ALLOWED_IMAGES  = {'png', 'jpg', 'jpeg', 'gif', 'webp'}
MAX_CONTENT_LEN = 16 * 1024 * 1024  # 16 MB
app.config['MAX_CONTENT_LENGTH'] = MAX_CONTENT_LEN

# MySQL configuration — edit these or use environment variables
DB_CONFIG = {
    'host':   os.environ.get('DB_HOST',   'localhost'),
    'user':   os.environ.get('DB_USER',   'root'),
    'passwd': os.environ.get('DB_PASS',   ''),
    'db':     os.environ.get('DB_NAME',   'portfolio_db'),
    'charset': 'utf8mb4',
}


# ─────────────────────────────────────────────
# Database Helper
# ─────────────────────────────────────────────
def get_db():
    """Return a new MySQLdb connection."""
    config = dict(DB_CONFIG)
    config['cursorclass'] = pymysql.cursors.DictCursor
    return MySQLdb.connect(**config)


def query_db(sql, args=(), one=False, commit=False):
    """Execute a query and return results as list-of-dicts."""
    conn = get_db()
    cur  = conn.cursor()
    cur.execute(sql, args)
    if commit:
        conn.commit()
        last_id = cur.lastrowid
        cur.close()
        conn.close()
        return last_id
    rv = cur.fetchone() if one else cur.fetchall()
    cur.close()
    conn.close()
    return rv


# ─────────────────────────────────────────────
# Auth Decorator
# ─────────────────────────────────────────────
def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if 'user_id' not in session:
            flash('Please log in to access this page.', 'warning')
            return redirect(url_for('login'))
        return f(*args, **kwargs)
    return decorated


# ─────────────────────────────────────────────
# File Upload Helper
# ─────────────────────────────────────────────
def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_IMAGES


def save_upload(file, subfolder):
    """Save an uploaded file and return the stored filename."""
    if file and allowed_file(file.filename):
        ext      = file.filename.rsplit('.', 1)[1].lower()
        filename = f"{uuid.uuid4().hex}.{ext}"
        dest     = os.path.join(UPLOAD_FOLDER, subfolder)
        os.makedirs(dest, exist_ok=True)
        file.save(os.path.join(dest, filename))
        return filename
    return None


# ─────────────────────────────────────────────
# Public Routes
# ─────────────────────────────────────────────
@app.route('/')
def index():
    """Landing page."""
    return render_template('index.html')


@app.route('/register', methods=['GET', 'POST'])
def register():
    if 'user_id' in session:
        return redirect(url_for('dashboard'))

    if request.method == 'POST':
        username  = request.form.get('username', '').strip().lower()
        email     = request.form.get('email', '').strip().lower()
        password  = request.form.get('password', '')
        full_name = request.form.get('full_name', '').strip()

        # Validation
        if not all([username, email, password, full_name]):
            flash('All fields are required.', 'danger')
            return render_template('register.html')

        if len(password) < 6:
            flash('Password must be at least 6 characters.', 'danger')
            return render_template('register.html')

        # Check duplicates
        existing = query_db(
            'SELECT id FROM users WHERE username=%s OR email=%s',
            (username, email), one=True
        )
        if existing:
            flash('Username or email already exists.', 'danger')
            return render_template('register.html')

        pw_hash = generate_password_hash(password)
        query_db(
            'INSERT INTO users (username, email, password_hash, full_name) VALUES (%s,%s,%s,%s)',
            (username, email, pw_hash, full_name), commit=True
        )
        flash('Account created! Please log in.', 'success')
        return redirect(url_for('login'))

    return render_template('register.html')


@app.route('/login', methods=['GET', 'POST'])
def login():
    if 'user_id' in session:
        return redirect(url_for('dashboard'))

    if request.method == 'POST':
        identifier = request.form.get('identifier', '').strip().lower()
        password   = request.form.get('password', '')

        user = query_db(
            'SELECT * FROM users WHERE username=%s OR email=%s',
            (identifier, identifier), one=True
        )
        if user and check_password_hash(user['password_hash'], password):
            session['user_id']  = user['id']
            session['username'] = user['username']
            session['full_name'] = user['full_name'] or user['username']
            flash(f"Welcome back, {session['full_name']}!", 'success')
            return redirect(url_for('dashboard'))
        else:
            flash('Invalid credentials. Please try again.', 'danger')

    return render_template('login.html')


@app.route('/logout')
def logout():
    session.clear()
    flash('You have been logged out.', 'info')
    return redirect(url_for('index'))


# ─────────────────────────────────────────────
# Dashboard
# ─────────────────────────────────────────────
@app.route('/dashboard')
@login_required
def dashboard():
    uid  = session['user_id']
    user = query_db('SELECT * FROM users WHERE id=%s', (uid,), one=True)

    achievements = query_db(
        'SELECT * FROM achievements WHERE user_id=%s ORDER BY date DESC', (uid,)
    )
    projects = query_db(
        'SELECT * FROM projects WHERE user_id=%s ORDER BY created_at DESC', (uid,)
    )
    skills = query_db(
        'SELECT * FROM skills WHERE user_id=%s ORDER BY percentage DESC', (uid,)
    )

    stats = {
        'achievements': len(achievements),
        'projects':     len(projects),
        'skills':       len(skills),
    }
    return render_template(
        'dashboard.html',
        user=user,
        achievements=achievements,
        projects=projects,
        skills=skills,
        stats=stats
    )


# ─────────────────────────────────────────────
# Profile
# ─────────────────────────────────────────────
@app.route('/profile/edit', methods=['GET', 'POST'])
@login_required
def edit_profile():
    uid  = session['user_id']
    user = query_db('SELECT * FROM users WHERE id=%s', (uid,), one=True)

    if request.method == 'POST':
        full_name  = request.form.get('full_name', '').strip()
        bio        = request.form.get('bio', '').strip()
        location   = request.form.get('location', '').strip()
        website    = request.form.get('website', '').strip()
        phone      = request.form.get('phone', '').strip()
        github     = request.form.get('github', '').strip()
        linkedin   = request.form.get('linkedin', '').strip()
        twitter    = request.form.get('twitter', '').strip()
        instagram  = request.form.get('instagram', '').strip()

        profile_pic = user['profile_pic']
        if 'profile_pic' in request.files:
            saved = save_upload(request.files['profile_pic'], 'profiles')
            if saved:
                profile_pic = saved

        query_db(
            '''UPDATE users SET full_name=%s, bio=%s, location=%s, website=%s,
               phone=%s, github=%s, linkedin=%s, twitter=%s, instagram=%s,
               profile_pic=%s WHERE id=%s''',
            (full_name, bio, location, website, phone, github, linkedin,
             twitter, instagram, profile_pic, uid),
            commit=True
        )
        session['full_name'] = full_name
        flash('Profile updated successfully!', 'success')
        return redirect(url_for('dashboard'))

    return render_template('edit_profile.html', user=user)


# ─────────────────────────────────────────────
# Achievements API
# ─────────────────────────────────────────────
@app.route('/api/achievements', methods=['GET'])
@login_required
def get_achievements():
    uid  = session['user_id']
    cat  = request.args.get('category', '')
    q    = request.args.get('q', '')

    sql  = 'SELECT * FROM achievements WHERE user_id=%s'
    args = [uid]

    if cat:
        sql  += ' AND category=%s'
        args.append(cat)
    if q:
        sql  += ' AND (title LIKE %s OR description LIKE %s)'
        args += [f'%{q}%', f'%{q}%']

    sql += ' ORDER BY date DESC'
    rows = query_db(sql, args)
    # Convert date to string for JSON
    result = []
    for r in rows:
        r = dict(r)
        if r.get('date'):
            r['date'] = str(r['date'])
        if r.get('created_at'):
            r['created_at'] = str(r['created_at'])
        if r.get('updated_at'):
            r['updated_at'] = str(r['updated_at'])
        result.append(r)
    return jsonify(result)


@app.route('/api/achievements', methods=['POST'])
@login_required
def add_achievement():
    uid   = session['user_id']
    title = request.form.get('title', '').strip()
    desc  = request.form.get('description', '').strip()
    date  = request.form.get('date', '') or None
    cat   = request.form.get('category', '').strip()
    image = None

    if not title:
        return jsonify({'error': 'Title is required'}), 400

    if 'image' in request.files:
        image = save_upload(request.files['image'], 'achievements')

    aid = query_db(
        'INSERT INTO achievements (user_id, title, description, date, category, image) VALUES (%s,%s,%s,%s,%s,%s)',
        (uid, title, desc, date, cat, image), commit=True
    )
    return jsonify({'success': True, 'id': aid}), 201


@app.route('/api/achievements/<int:aid>', methods=['GET'])
@login_required
def get_achievement(aid):
    uid = session['user_id']
    row = query_db('SELECT * FROM achievements WHERE id=%s AND user_id=%s', (aid, uid), one=True)
    if not row:
        return jsonify({'error': 'Not found'}), 404
    row = dict(row)
    if row.get('date'):
        row['date'] = str(row['date'])
    return jsonify(row)


@app.route('/api/achievements/<int:aid>', methods=['PUT'])
@login_required
def edit_achievement(aid):
    uid   = session['user_id']
    row   = query_db('SELECT * FROM achievements WHERE id=%s AND user_id=%s', (aid, uid), one=True)
    if not row:
        return jsonify({'error': 'Not found'}), 404

    title = request.form.get('title', row['title']).strip()
    desc  = request.form.get('description', row['description'] or '').strip()
    date  = request.form.get('date', '') or None
    cat   = request.form.get('category', row['category'] or '').strip()
    image = row['image']

    if 'image' in request.files:
        saved = save_upload(request.files['image'], 'achievements')
        if saved:
            image = saved

    query_db(
        'UPDATE achievements SET title=%s, description=%s, date=%s, category=%s, image=%s WHERE id=%s AND user_id=%s',
        (title, desc, date, cat, image, aid, uid), commit=True
    )
    return jsonify({'success': True})


@app.route('/api/achievements/<int:aid>', methods=['DELETE'])
@login_required
def delete_achievement(aid):
    uid = session['user_id']
    query_db('DELETE FROM achievements WHERE id=%s AND user_id=%s', (aid, uid), commit=True)
    return jsonify({'success': True})


# ─────────────────────────────────────────────
# Projects API
# ─────────────────────────────────────────────
@app.route('/api/projects', methods=['GET'])
@login_required
def get_projects():
    uid  = session['user_id']
    rows = query_db('SELECT * FROM projects WHERE user_id=%s ORDER BY created_at DESC', (uid,))
    result = []
    for r in rows:
        r = dict(r)
        if r.get('created_at'):
            r['created_at'] = str(r['created_at'])
        result.append(r)
    return jsonify(result)


@app.route('/api/projects', methods=['POST'])
@login_required
def add_project():
    uid    = session['user_id']
    title  = request.form.get('title', '').strip()
    desc   = request.form.get('description', '').strip()
    github = request.form.get('github_url', '').strip()
    live   = request.form.get('live_url', '').strip()
    techs  = request.form.get('technologies', '').strip()
    image  = None

    if not title:
        return jsonify({'error': 'Title is required'}), 400

    if 'image' in request.files:
        image = save_upload(request.files['image'], 'projects')

    pid = query_db(
        'INSERT INTO projects (user_id, title, description, image, github_url, live_url, technologies) VALUES (%s,%s,%s,%s,%s,%s,%s)',
        (uid, title, desc, image, github, live, techs), commit=True
    )
    return jsonify({'success': True, 'id': pid}), 201


@app.route('/api/projects/<int:pid>', methods=['DELETE'])
@login_required
def delete_project(pid):
    uid = session['user_id']
    query_db('DELETE FROM projects WHERE id=%s AND user_id=%s', (pid, uid), commit=True)
    return jsonify({'success': True})


# ─────────────────────────────────────────────
# Skills API
# ─────────────────────────────────────────────
@app.route('/api/skills', methods=['GET'])
@login_required
def get_skills():
    uid  = session['user_id']
    rows = query_db('SELECT * FROM skills WHERE user_id=%s ORDER BY percentage DESC', (uid,))
    return jsonify([dict(r) for r in rows])


@app.route('/api/skills', methods=['POST'])
@login_required
def add_skill():
    uid  = session['user_id']
    name = request.form.get('name', '').strip()
    pct  = request.form.get('percentage', 0)
    cat  = request.form.get('category', '').strip()

    if not name:
        return jsonify({'error': 'Skill name is required'}), 400

    try:
        pct = max(0, min(100, int(pct)))
    except ValueError:
        pct = 0

    sid = query_db(
        'INSERT INTO skills (user_id, name, percentage, category) VALUES (%s,%s,%s,%s)',
        (uid, name, pct, cat), commit=True
    )
    return jsonify({'success': True, 'id': sid}), 201


@app.route('/api/skills/<int:sid>', methods=['DELETE'])
@login_required
def delete_skill(sid):
    uid = session['user_id']
    query_db('DELETE FROM skills WHERE id=%s AND user_id=%s', (sid, uid), commit=True)
    return jsonify({'success': True})


# ─────────────────────────────────────────────
# Public Portfolio Page
# ─────────────────────────────────────────────
@app.route('/portfolio/<username>')
def public_portfolio(username):
    user = query_db('SELECT * FROM users WHERE username=%s', (username.lower(),), one=True)
    if not user:
        return render_template('404.html'), 404

    uid          = user['id']
    achievements = query_db('SELECT * FROM achievements WHERE user_id=%s ORDER BY date DESC', (uid,))
    projects     = query_db('SELECT * FROM projects WHERE user_id=%s ORDER BY created_at DESC', (uid,))
    skills       = query_db('SELECT * FROM skills WHERE user_id=%s ORDER BY percentage DESC', (uid,))

    return render_template(
        'portfolio.html',
        user=user,
        achievements=achievements,
        projects=projects,
        skills=skills
    )


# ─────────────────────────────────────────────
# PDF Export
# ─────────────────────────────────────────────
@app.route('/portfolio/<username>/pdf')
def export_pdf(username):
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import cm
    from reportlab.lib import colors
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
    from io import BytesIO
    from flask import make_response

    user = query_db('SELECT * FROM users WHERE username=%s', (username.lower(),), one=True)
    if not user:
        return 'User not found', 404

    uid          = user['id']
    achievements = query_db('SELECT * FROM achievements WHERE user_id=%s ORDER BY date DESC', (uid,))
    projects     = query_db('SELECT * FROM projects WHERE user_id=%s ORDER BY created_at DESC', (uid,))
    skills       = query_db('SELECT * FROM skills WHERE user_id=%s ORDER BY percentage DESC', (uid,))

    buffer = BytesIO()
    doc    = SimpleDocTemplate(buffer, pagesize=A4,
                               rightMargin=2*cm, leftMargin=2*cm,
                               topMargin=2*cm, bottomMargin=2*cm)

    styles  = getSampleStyleSheet()
    primary = colors.HexColor('#6C63FF')
    dark    = colors.HexColor('#1a1a2e')

    title_style = ParagraphStyle('Title', parent=styles['Title'],
                                 textColor=primary, fontSize=26, spaceAfter=4)
    h2_style    = ParagraphStyle('H2', parent=styles['Heading2'],
                                 textColor=primary, fontSize=14, spaceBefore=12, spaceAfter=4)
    body_style  = styles['BodyText']

    story = []

    # Header
    story.append(Paragraph(user['full_name'] or username, title_style))
    if user['bio']:
        story.append(Paragraph(user['bio'], body_style))
    story.append(Spacer(1, 0.3*cm))

    contact_parts = []
    if user['email']:    contact_parts.append(f"Email: {user['email']}")
    if user['location']: contact_parts.append(f"Location: {user['location']}")
    if user['website']:  contact_parts.append(f"Website: {user['website']}")
    if user['github']:   contact_parts.append(f"GitHub: {user['github']}")
    if user['linkedin']: contact_parts.append(f"LinkedIn: {user['linkedin']}")
    if contact_parts:
        story.append(Paragraph(' | '.join(contact_parts), body_style))

    story.append(HRFlowable(width='100%', thickness=1, color=primary, spaceAfter=8))

    # Skills
    if skills:
        story.append(Paragraph('Skills', h2_style))
        skill_data = [['Skill', 'Category', 'Proficiency']]
        for s in skills:
            skill_data.append([s['name'], s['category'] or '-', f"{s['percentage']}%"])
        t = Table(skill_data, colWidths=[6*cm, 5*cm, 4*cm])
        t.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), primary),
            ('TEXTCOLOR',  (0,0), (-1,0), colors.white),
            ('FONTNAME',   (0,0), (-1,0), 'Helvetica-Bold'),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#f0f0ff')]),
            ('GRID',       (0,0), (-1,-1), 0.5, colors.lightgrey),
            ('ALIGN',      (2,0), (2,-1), 'CENTER'),
        ]))
        story.append(t)
        story.append(Spacer(1, 0.4*cm))

    # Projects
    if projects:
        story.append(Paragraph('Projects', h2_style))
        for p in projects:
            story.append(Paragraph(f"<b>{p['title']}</b>", body_style))
            if p['description']:
                story.append(Paragraph(p['description'], body_style))
            links = []
            if p['github_url']: links.append(f"GitHub: {p['github_url']}")
            if p['live_url']:   links.append(f"Live: {p['live_url']}")
            if links:
                story.append(Paragraph(' | '.join(links), body_style))
            if p['technologies']:
                story.append(Paragraph(f"Tech: {p['technologies']}", body_style))
            story.append(Spacer(1, 0.2*cm))

    # Achievements
    if achievements:
        story.append(Paragraph('Achievements', h2_style))
        for a in achievements:
            date_str = str(a['date']) if a['date'] else ''
            story.append(Paragraph(f"<b>{a['title']}</b>  {date_str}", body_style))
            if a['category']:
                story.append(Paragraph(f"Category: {a['category']}", body_style))
            if a['description']:
                story.append(Paragraph(a['description'], body_style))
            story.append(Spacer(1, 0.2*cm))

    doc.build(story)
    pdf_data = buffer.getvalue()
    buffer.close()

    response = make_response(pdf_data)
    response.headers['Content-Type']        = 'application/pdf'
    response.headers['Content-Disposition'] = f'attachment; filename="{username}_portfolio.pdf"'
    return response


# ─────────────────────────────────────────────
# Static Upload Serving
# ─────────────────────────────────────────────
@app.route('/uploads/<path:filename>')
def uploaded_file(filename):
    return send_from_directory(UPLOAD_FOLDER, filename)


# ─────────────────────────────────────────────
# Error Handlers
# ─────────────────────────────────────────────
@app.errorhandler(404)
def not_found(e):
    return render_template('404.html'), 404


@app.errorhandler(413)
def too_large(e):
    flash('File too large. Maximum size is 16 MB.', 'danger')
    return redirect(request.referrer or url_for('dashboard'))


# ─────────────────────────────────────────────
# Run
# ─────────────────────────────────────────────
if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
