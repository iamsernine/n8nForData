from fastapi import APIRouter

from app.engine.registry import list_node_catalog

router = APIRouter()


@router.get("")
async def list_nodes() -> list[dict]:
    return list_node_catalog()


@router.get("/{node_type}")
async def get_node_schema(node_type: str) -> dict:
    catalog = {n["type"]: n for n in list_node_catalog()}
    if node_type not in catalog:
        return {"error": "unknown_node", "type": node_type}
    return catalog[node_type]
