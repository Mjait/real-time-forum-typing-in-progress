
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
    return (...args) => {
        clearTimeout(timerId)
        timerId = setTimeout(() => {
            func(...args)
        }, delay);
    }
}