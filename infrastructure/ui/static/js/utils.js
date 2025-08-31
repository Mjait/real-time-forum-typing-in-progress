
export function throttle(func, delay) {
    let canCall = true
    return (...args) => {
        if (!canCall) return
        canCall = false
        func(...args)
        setTimeout(() => canCall = true, delay)
    }
}