from fastapi import APIRouter

from app.engine.registry import get_catalog_map, import_nodes, list_node_catalog, NODE_CLASSES

router = APIRouter()


@router.get("")
async def list_nodes() -> list[dict]:
    import_nodes()
    catalog = list_node_catalog()
    result = []
    for entry in catalog:
        node_type = entry["type"]
        item = dict(entry)
        item["implemented"] = node_type in NODE_CLASSES
        if node_type in NODE_CLASSES:
            meta = NODE_CLASSES[node_type].metadata
            item["parameter_schema"] = meta.parameter_schema
        result.append(item)
    return result


@router.get("/{node_type}")
async def get_node_schema(node_type: str) -> dict:
    import_nodes()
    catalog = get_catalog_map()
    if node_type not in catalog:
        return {"error": "unknown_node", "type": node_type}
    entry = dict(catalog[node_type])
    if node_type in NODE_CLASSES:
        entry["parameter_schema"] = NODE_CLASSES[node_type].metadata.parameter_schema
    return entry
