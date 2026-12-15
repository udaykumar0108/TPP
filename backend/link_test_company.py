
from app.database import SessionLocal
from app.models.company import Company
from app.models.user import User

db = SessionLocal()

try:
    user = db.query(User).filter(
        User.email == "kalyani@gmail.com"
    ).first()

    if user is None:
        raise Exception("HR user not found")

    if user.role.upper() != "HR":
        raise Exception("This account is not an HR account")

    if user.company_id is not None:
        print("This HR account is already linked to a company.")
        print("Company ID:", user.company_id)
    else:
        company = db.query(Company).filter(
            Company.company_name == "TPP Test Company"
        ).first()

        if company is None:
            company = Company(
                company_name="TPP Test Company",
                industry="Information Technology",
                country="India",
                hr_contact_name=user.full_name,
                hr_designation="HR Manager",
                hr_contact_email=user.email,
                verification_status="PENDING"
            )
            db.add(company)
            db.flush()

        user.company_id = company.id
        db.commit()

        print("Test company created/linked successfully!")
        print("Company ID:", company.id)
        print("HR User:", user.email)
        print("Company:", company.company_name)

except Exception as error:
    db.rollback()
    print("Error:", error)

finally:
    db.close()
