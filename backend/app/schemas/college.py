
from pydantic import BaseModel, ConfigDict


class CollegeOptionResponse(BaseModel):
    id: int
    college_name: str
    college_code: str
    university_name: str | None = None
    city: str | None = None
    state: str | None = None

    model_config = ConfigDict(from_attributes=True)
