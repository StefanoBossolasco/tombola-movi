// Rules of the draw, shared by the phone and the tests.
const isValid = (n) => Number.isInteger(n) && n >= 1 && n <= 90

export function apply(numbers, action, { n, from, to } = {}) {
  switch (action) {
    case 'add':
      if (!isValid(n)) throw new Error('Inserisci un numero da 1 a 90')
      if (numbers.includes(n)) throw new Error(`Il ${n} è già uscito`)
      return [...numbers, n]
    case 'change':
      if (!isValid(to)) throw new Error('Inserisci un numero da 1 a 90')
      if (!numbers.includes(from)) throw new Error(`Il ${from} non c'è più`)
      if (from !== to && numbers.includes(to)) throw new Error(`Il ${to} è già uscito`)
      return numbers.map((x) => (x === from ? to : x))
    case 'remove':
      return numbers.filter((x) => x !== n)
    case 'reset':
      return []
    default:
      throw new Error(`Azione sconosciuta: ${action}`)
  }
}
