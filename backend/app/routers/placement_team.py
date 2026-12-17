from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.database import get_db
from app.models import PlacementTeamMember, Role, TPOProfile, User
from app.schemas.placement_team import TeamMemberCreate, TeamMemberRead


router = APIRouter(prefix="/api/placement-team", tags=["Placement team"])
Db = Annotated[Session, Depends(get_db)]
TPOUser = Annotated[User, Depends(require_roles(Role.TPO))]


def _college_id(db: Session, user: User) -> int:
    profile = db.query(TPOProfile).filter_by(user_id=user.id).first()
    if profile is None:
        raise HTTPException(status_code=403, detail="TPO account has no assigned college")
    return profile.college_id


def _member_for_college(
    db: Session, college_id: int, member_id: int
) -> PlacementTeamMember:
    member = (
        db.query(PlacementTeamMember)
        .filter_by(id=member_id, college_id=college_id)
        .first()
    )
    if member is None:
        raise HTTPException(status_code=404, detail="Placement team member not found")
    return member


@router.get("", response_model=list[TeamMemberRead])
def list_placement_team(db: Db, user: TPOUser) -> list[PlacementTeamMember]:
    college_id = _college_id(db, user)
    return (
        db.query(PlacementTeamMember)
        .filter_by(college_id=college_id)
        .order_by(PlacementTeamMember.name, PlacementTeamMember.id)
        .all()
    )


@router.post(
    "",
    response_model=TeamMemberRead,
    status_code=status.HTTP_201_CREATED,
)
def create_placement_team_member(
    payload: TeamMemberCreate, db: Db, user: TPOUser
) -> PlacementTeamMember:
    member = PlacementTeamMember(
        **payload.model_dump(),
        college_id=_college_id(db, user),
    )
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


@router.put("/{member_id}", response_model=TeamMemberRead)
def update_placement_team_member(
    member_id: int,
    payload: TeamMemberCreate,
    db: Db,
    user: TPOUser,
) -> PlacementTeamMember:
    member = _member_for_college(db, _college_id(db, user), member_id)
    for field, value in payload.model_dump().items():
        setattr(member, field, value)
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


@router.delete("/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_placement_team_member(
    member_id: int, db: Db, user: TPOUser
) -> Response:
    member = _member_for_college(db, _college_id(db, user), member_id)
    db.delete(member)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
