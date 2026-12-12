from sqlalchemy import Column, Date, ForeignKey, Index, Integer, Numeric, String, Text

from backend.database import Base


class Student(Base):
    """Student roster fields plus the detail fields used by the profile form."""

    __tablename__ = "students"
    __table_args__ = (
        Index("ix_students_college_status", "college_id", "status"),
    )

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(150), nullable=False)
    email = Column(String(255), nullable=False, unique=True, index=True)
    phone = Column(String(30), nullable=False, default="")
    department = Column(String(150), nullable=False, default="")
    graduation_year = Column(String(20), nullable=False, default="")
    status = Column(String(20), nullable=False, default="Active")
    date_of_birth = Column(Date, nullable=True)
    gender = Column(String(40), nullable=True)
    address = Column(Text, nullable=True)
    cgpa = Column(String(20), nullable=True)
    skills = Column(Text, nullable=True)
    projects = Column(Text, nullable=True)
    certifications = Column(Text, nullable=True)
    internship = Column(Text, nullable=True)
    backlog_count = Column(Integer, nullable=True)
    experience_years = Column(Numeric(5, 2), nullable=True)
    college_id = Column(Integer, ForeignKey("colleges.id"), nullable=True)
    resume_storage_key = Column(String(80), nullable=True)
    resume_file_name = Column(String(255), nullable=True)
    resume_content_type = Column(String(100), nullable=True)
    resume_size_bytes = Column(Integer, nullable=True)

    @property
    def name(self) -> str:
        """Expose the roster's `name` field while storing it as `full_name`."""
        return self.full_name

    @property
    def year(self) -> str:
        """Expose the roster's `year` field while storing `graduation_year`."""
        return self.graduation_year
