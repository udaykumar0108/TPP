"""Routes for adding, listing, and removing placement-team contacts."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.api.dependencies import get_db
from backend.models import PlacementTeamMember
from backend.schemas import TeamMemberCreate, TeamMemberRead

router = APIRouter(prefix="/api/placement-team", tags=["placement team"])


@router.post(
    "", response_model=TeamMemberRead, status_code=status.HTTP_201_CREATED
)
def create_member(
    member_data: TeamMemberCreate, db: Session = Depends(get_db)
) -> PlacementTeamMember:
    member = PlacementTeamMember(**member_data.model_dump())
    db.add(member)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A placement team member with this email already exists",
        ) from None
    db.refresh(member)
    return member


@router.get("", response_model=list[TeamMemberRead])
def list_members(db: Session = Depends(get_db)) -> list[PlacementTeamMember]:
    return (
        db.query(PlacementTeamMember)
        .order_by(PlacementTeamMember.name)
        .all()
    )


@router.delete("/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_member(member_id: int, db: Session = Depends(get_db)) -> None:
    member = (
        db.query(PlacementTeamMember)
        .filter(PlacementTeamMember.id == member_id)
        .first()
    )
    if member is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    db.delete(member)
    db.commit()
