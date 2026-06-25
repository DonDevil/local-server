from server.auth_utils import login_required
from server.admin_utils import admin_required
from flask import(
    Blueprint,
    render_template,
    session,
    redirect  
) 

main_bp = Blueprint("main", __name__)


@main_bp.route("/")
def login():
    if "user_id" in session:
        return redirect("/dashboard")
    return render_template("login.html")

@main_bp.route("/dashboard")
@login_required
def dashboard():
    return render_template("dashboard.html")

@main_bp.route("/home")
@login_required
def home():
    return render_template("home.html")

@main_bp.route("/admin")
@login_required
@admin_required
def admin():
    return render_template("admin.html")

@main_bp.route("/accounts")
@login_required
@admin_required
def accounts():
    return render_template("accounts.html")