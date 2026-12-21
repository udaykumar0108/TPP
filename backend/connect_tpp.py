"""Configure the existing local tpp dashboard tables without seeding data."""
import os
import secrets
import tkinter as tk
from pathlib import Path
from tkinter import ttk

import psycopg
from sqlalchemy.engine import URL


def configure(username, password):
    target = dict(host="127.0.0.1", port=5432, dbname="tpp", user=username, password=password)
    with psycopg.connect(**target, connect_timeout=5) as db:
        db.execute("SET TRANSACTION READ ONLY")
        if db.execute("SELECT current_database(), inet_server_port()").fetchone() != ("tpp", 5432):
            return "Unexpected database. No settings saved."
        if db.execute("SELECT count(*) FROM public.dashboard_users").fetchone()[0] < 5:
            return "Missing migrated accounts. No settings saved."
        if not db.execute("""
            SELECT count(*) >= 56 AND bool_and(
                has_table_privilege(oid,'SELECT') AND has_table_privilege(oid,'INSERT')
                AND has_table_privilege(oid,'UPDATE') AND has_table_privilege(oid,'DELETE'))
            FROM pg_class WHERE relnamespace='public'::regnamespace AND relkind='r'
            AND starts_with(relname,'dashboard_') AND relname <> 'dashboard_account_links'
        """).fetchone()[0]:
            return "This login needs read and write access to the dashboard tables."
    url = URL.create("postgresql+psycopg", username=username, password=password,
                     host="127.0.0.1", port=5432, database="tpp",
                     query={"options": "-csearch_path=public"})
    key = secrets.token_urlsafe(48)
    storage = Path(os.environ["LOCALAPPDATA"]) / "TPP" / "tpp-files"
    config = Path(__file__).with_name(".env.dashboard.local")
    with config.open("x", encoding="utf8") as f:
        f.write(f"DATABASE_URL={url.render_as_string(hide_password=False)}\n"
                f"TPP_DASHBOARD_TABLES=1\nSECRET_KEY={key}\nJWT_SECRET_KEY={key}\n"
                f"TPP_PRIVATE_STORAGE_DIR={storage.as_posix()}\n")


def main():
    window = tk.Tk()
    window.title("TPP Fresh – Local PostgreSQL connection")
    window.attributes("-topmost", True)
    window.after(2500, lambda: window.attributes("-topmost", False))
    box = ttk.Frame(window, padding=20)
    box.pack()
    ttk.Label(box, text="Connect to tpp.public on 127.0.0.1:5432", font=("Segoe UI", 12, "bold")).pack()
    ttk.Label(box, text="Use your existing PostgreSQL login. Prefer a restricted app role.").pack(pady=8)
    ttk.Label(box, text="PostgreSQL username").pack(anchor="w")
    user = ttk.Entry(box, width=48)
    user.pack(fill="x")
    ttk.Label(box, text="PostgreSQL password").pack(anchor="w", pady=(8, 0))
    password = ttk.Entry(box, show="*", width=48)
    password.pack(fill="x")
    status = ttk.Label(box, text="Not connected yet. Verification will save the connection in "
                                  "TPP_Fresh/backend/.env.dashboard.local outside Git. "
                                  "This window closes on success.",
                       wraplength=410)
    status.pack(pady=12)

    def save(event=None):
        if not user.get().strip() or not password.get():
            status.configure(text="Please enter both fields.")
            return
        try:
            error = configure(user.get().strip(), password.get())
        except psycopg.errors.InsufficientPrivilege:
            error = "This login needs access to public.dashboard_users."
        except psycopg.Error:
            error = "Connection failed. Check your PostgreSQL login and port 5432."
        except FileExistsError:
            error = "A local configuration already exists. It was left unchanged."
        except OSError:
            error = "Unable to save the connection file."
        if error:
            print(error, flush=True)
            status.configure(text=error)
        else:
            print("Local connection verified and saved.", flush=True)
            window.destroy()

    ttk.Button(box, text="Verify and save connection", command=save).pack()
    user.focus_set()
    window.bind("<Return>", save)
    window.mainloop()


if __name__ == "__main__":
    main()
