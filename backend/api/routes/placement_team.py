"""Routes for adding, listing, and removing placement-team contacts."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.api.dependencies import get_db, require_college_access, require_roles
from backend.models import PlacementTeamMember, User
from backend.schemas import TeamMemberCreate, TeamMemberRead

router = APIRouter(prefix="/api/placement-team", tags=["placement team"])


@router.post(
    "",
    response_model=TeamMemberRead,
    status_code=status.HTTP_201_CREATED,
    summary="Add a placement team member to the TPO's college",
    responses={403: {"description": "Only a TPO assigned to a college may add team members."}},
)
def create_member(
    member_data: TeamMemberCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> PlacementTeamMember:
    if user.college_id is None:
        raise HTTPException(status_code=403, detail="TPO account has no assigned college")
    member = PlacementTeamMember(
        **member_data.model_dump(), college_id=user.college_id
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


@router.get("", response_model=list[TeamMemberRead])
def list_members(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> list[PlacementTeamMember]:
    if user.college_id is None:
        raise HTTPException(status_code=403, detail="TPO account has no assigned college")
    return (
        db.query(PlacementTeamMember)
        .filter(PlacementTeamMember.college_id == user.college_id)
        .order_by(PlacementTeamMember.name)
        .all()
    )


@router.put(
    "/{member_id}",
    response_model=TeamMemberRead,
    summary="Update a placement team member",
    responses={
        403: {"description": "The member is outside the TPO's college."},
        404: {"description": "Team member does not exist."},
        409: {"description": "Team member email already exists."},
    },
)
def update_member(
    member_id: int,
    member_data: TeamMemberCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> PlacementTeamMember:
    member = (
        db.query(PlacementTeamMember)
        .filter(PlacementTeamMember.id == member_id)
        .first()
    )
    if member is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    require_college_access(user, member.college_id)
    for field, value in member_data.model_dump().items():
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
def delete_member(
    member_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> None:
    member = (
        db.query(PlacementTeamMember)
        .filter(PlacementTeamMember.id == member_id)
        .first()
    )
    if member is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    require_college_access(user, member.college_id)
    db.delete(member)
    db.commit()
