from fastapi import HTTPException, status


class DataFlowException(HTTPException):
    def __init__(self, status_code: int, detail: str, error_code: str | None = None):
        super().__init__(status_code=status_code, detail=detail)
        self.error_code = error_code


class ValidationError(DataFlowException):
    def __init__(self, detail: str, errors: list | None = None):
        super().__init__(status.HTTP_422_UNPROCESSABLE_ENTITY, detail)
        self.errors = errors or []
