from fastapi import APIRouter

router = APIRouter()


@router.post("/register")
async def register() -> dict[str, str]:
    return {"status": "not_implemented"}


@router.post("/login")
async def login() -> dict[str, str]:
    return {"status": "not_implemented"}


@router.post("/refresh")
async def refresh() -> dict[str, str]:
    return {"status": "not_implemented"}


@router.post("/logout")
async def logout() -> dict[str, str]:
    return {"status": "not_implemented"}


@router.get("/me")
async def me() -> dict[str, str]:
    return {"status": "not_implemented"}
