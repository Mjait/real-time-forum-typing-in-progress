
export function throttle(func, delay) {
    let canCall = true
    return (...args) => {
        if (!canCall) return
        canCall = false
        func(...args)
        setTimeout(() => canCall = true, delay)
    }
}

export function debounce(func, delay) {
    let timerId
    let canCall = true
    return (...args) => {
        if (canCall) {
            func(...args)
            canCall = false
        }
        clearTimeout(timerId)
        timerId = setTimeout(() => {
            canCall = true
        }, delay)
    }
}