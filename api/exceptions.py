from __future__ import annotations

from rest_framework import status
from rest_framework.exceptions import ErrorDetail, ValidationError
from rest_framework.views import exception_handler


def _normalize_validation_fields(detail):
    if isinstance(detail, dict):
        normalized = {}
        for key, value in detail.items():
            normalized[str(key)] = _normalize_validation_fields(value)
        return normalized

    if isinstance(detail, list):
        return [str(item) if isinstance(item, ErrorDetail) else item for item in detail]

    if isinstance(detail, ErrorDetail):
        return str(detail)

    return detail


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return response

    code = 'error'
    message = 'Erro ao processar a requisição.'
    fields = {}

    if isinstance(exc, ValidationError):
        code = 'validation_error'
        message = 'Dados inválidos.'
        fields = _normalize_validation_fields(getattr(exc, 'detail', {})) or {}

        if isinstance(fields, dict):
            non_field = fields.get('non_field_errors')
            if isinstance(non_field, list) and non_field:
                message = str(non_field[0])
            elif isinstance(non_field, str):
                message = non_field
        elif isinstance(fields, list) and fields:
            message = str(fields[0])
            fields = {}

        response.data = {
            'error': {
                'code': code,
                'message': message,
                'fields': fields if isinstance(fields, dict) else {},
            }
        }
        return response

    if response.status_code == status.HTTP_401_UNAUTHORIZED:
        code = 'unauthorized'
        message = 'Autenticação necessária.'
    elif response.status_code == status.HTTP_404_NOT_FOUND:
        code = 'not_found'
        detail = response.data.get('detail') if isinstance(response.data, dict) else None
        message = str(detail) if detail else 'Recurso não encontrado.'
    elif response.status_code == status.HTTP_403_FORBIDDEN:
        code = 'forbidden'
        message = 'Você não tem permissão para executar esta ação.'
    else:
        detail = response.data.get('detail') if isinstance(response.data, dict) else None
        message = str(detail) if detail else message

    response.data = {
        'error': {
            'code': code,
            'message': message,
        }
    }
    return response