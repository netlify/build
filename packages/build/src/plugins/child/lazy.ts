// Add a `object[propName]` whose value is the return value of `getFunc()`, but
// is only retrieved when accessed.
export const addLazyProp = function (object: object, propName: string, getFunc: () => unknown): void {
  let hasValue = false
  let value: unknown

  // Mutation is required due to the usage of `Object.defineProperty()`
  Object.defineProperty(object, propName, {
    get() {
      if (!hasValue) {
        value = getFunc()
        hasValue = true
      }

      return value
    },
    enumerable: true,
    configurable: true,
  })
}
