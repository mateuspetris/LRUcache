// Converts any request failure into { status, message }.
export function toApiError(error) {
    const response = error?.response

    if (!response) {
        if (error?.code === 'ECONNABORTED') return { status: 0, message: 'o servidor demorou a responder' }
        return { status: 0, message: 'servidor indisponível' }
    }

    const body = response.data ?? {}
    const message = body.message || body.detail || body.title || `erro ${response.status}`

    return { status: response.status, message }
}
