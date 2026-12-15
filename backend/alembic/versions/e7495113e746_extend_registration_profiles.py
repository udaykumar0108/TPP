
"""extend registration profiles

Revision ID: e7495113e746
Revises: 8c3c2b22c8bc
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'e7495113e746'
down_revision: Union[str, Sequence[str], None] = '8c3c2b22c8bc'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:

    # User fields
    op.add_column(
        'users',
        sa.Column('phone', sa.String(length=20), nullable=True)
    )

    # College fields
    op.add_column(
        'colleges',
        sa.Column('college_type', sa.String(length=100), nullable=True)
    )
    op.add_column(
        'colleges',
        sa.Column('website', sa.String(length=255), nullable=True)
    )
    op.add_column(
        'colleges',
        sa.Column('departments', sa.JSON(), nullable=True)
    )
    op.add_column(
        'colleges',
        sa.Column('graduation_years', sa.JSON(), nullable=True)
    )
    op.add_column(
        'colleges',
        sa.Column('placement_office_email', sa.String(length=255), nullable=True)
    )
    op.add_column(
        'colleges',
        sa.Column('placement_office_phone', sa.String(length=20), nullable=True)
    )
    op.add_column(
        'colleges',
        sa.Column('verification_document', sa.String(length=500), nullable=True)
    )

    op.alter_column(
        'colleges',
        'college_code',
        existing_type=sa.VARCHAR(length=50),
        nullable=True
    )

    # HR profile fields
    op.add_column(
        'hr_profiles',
        sa.Column('website', sa.String(length=255), nullable=True)
    )
    op.add_column(
        'hr_profiles',
        sa.Column('industry', sa.String(length=150), nullable=True)
    )
    op.add_column(
        'hr_profiles',
        sa.Column('company_size', sa.String(length=100), nullable=True)
    )
    op.add_column(
        'hr_profiles',
        sa.Column('headquarters', sa.String(length=255), nullable=True)
    )
    op.add_column(
        'hr_profiles',
        sa.Column('country', sa.String(length=100), nullable=True)
    )
    op.add_column(
        'hr_profiles',
        sa.Column('recruitment_email', sa.String(length=255), nullable=True)
    )
    op.add_column(
        'hr_profiles',
        sa.Column('verification_document', sa.String(length=500), nullable=True)
    )

    # Student profile fields
    op.add_column(
        'student_profiles',
        sa.Column('degree', sa.String(length=150), nullable=True)
    )

    # Rename instead of dropping the existing department data.
    op.alter_column(
        'student_profiles',
        'department',
        new_column_name='branch',
        existing_type=sa.String(length=150),
        existing_nullable=False
    )

    # Student ID becomes optional.
    op.alter_column(
        'student_profiles',
        'roll_number',
        existing_type=sa.VARCHAR(length=50),
        nullable=True
    )


def downgrade() -> None:

    # Restore previous student schema.
    op.alter_column(
        'student_profiles',
        'roll_number',
        existing_type=sa.VARCHAR(length=50),
        nullable=False
    )

    op.alter_column(
        'student_profiles',
        'branch',
        new_column_name='department',
        existing_type=sa.String(length=150),
        existing_nullable=False
    )

    op.drop_column('student_profiles', 'degree')

    # Remove HR fields.
    op.drop_column('hr_profiles', 'verification_document')
    op.drop_column('hr_profiles', 'recruitment_email')
    op.drop_column('hr_profiles', 'country')
    op.drop_column('hr_profiles', 'headquarters')
    op.drop_column('hr_profiles', 'company_size')
    op.drop_column('hr_profiles', 'industry')
    op.drop_column('hr_profiles', 'website')

    # Restore college code requirement.
    op.alter_column(
        'colleges',
        'college_code',
        existing_type=sa.VARCHAR(length=50),
        nullable=False
    )

    # Remove college fields.
    op.drop_column('colleges', 'verification_document')
    op.drop_column('colleges', 'placement_office_phone')
    op.drop_column('colleges', 'placement_office_email')
    op.drop_column('colleges', 'graduation_years')
    op.drop_column('colleges', 'departments')
    op.drop_column('colleges', 'website')
    op.drop_column('colleges', 'college_type')

    # Remove user field.
    op.drop_column('users', 'phone')
