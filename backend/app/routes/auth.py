from fastapi import APIRouter, Depends, HTTPException, Response, status
from pymongo.database import Database

from app.core.config import settings
from app.core.database import get_database
from app.core.security import clear_auth_cookie, get_current_user, set_auth_cookie
from app.schemas.auth import (
    AuthSessionResponse,
    AuthUserResponse,
    ChangePasswordRequest,
    DeleteAccountRequest,
    LoginRequest,
    RegisterRequest,
)
from app.services.auth_service import (
    EmailAlreadyExistsError,
    InvalidConfirmationError,
    InvalidCredentialsError,
    authenticate_user,
    change_user_password,
    delete_user_account,
    register_user,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=AuthSessionResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(
    payload: RegisterRequest,
    response: Response,
    db: Database = Depends(get_database),
):
    try:
        user, token = register_user(db, payload)
    except EmailAlreadyExistsError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=str(exc)
        ) from exc

    set_auth_cookie(response, token)
    return AuthSessionResponse(
        user=AuthUserResponse(**user),
        message="Account created successfully.",
        expires_in_minutes=settings.jwt_expire_minutes,
        access_token=token,
    )


@router.post("/login", response_model=AuthSessionResponse)
def login(
    payload: LoginRequest,
    response: Response,
    db: Database = Depends(get_database),
):
    try:
        user, token = authenticate_user(db, payload)
    except InvalidCredentialsError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail=str(exc)
        ) from exc

    set_auth_cookie(response, token)
    return AuthSessionResponse(
        user=AuthUserResponse(**user),
        message="Signed in successfully.",
        expires_in_minutes=settings.jwt_expire_minutes,
        access_token=token,
    )


@router.post("/logout")
def logout(response: Response):
    clear_auth_cookie(response)
    return {"status": "logged_out"}


@router.get("/me", response_model=AuthUserResponse)
def get_me(current_user: dict = Depends(get_current_user)):
    return AuthUserResponse(**current_user)


@router.post("/change-password")
def update_password(
    payload: ChangePasswordRequest,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    try:
        change_user_password(db, current_user["id"], payload)
    except InvalidCredentialsError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc
    return {"status": "password_updated"}


@router.delete("/account")
def remove_account(
    payload: DeleteAccountRequest,
    response: Response,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    try:
        delete_user_account(db, current_user["id"], payload)
    except InvalidConfirmationError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc
    except InvalidCredentialsError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail=str(exc)
        ) from exc

    clear_auth_cookie(response)
    return {"status": "account_deleted"}
