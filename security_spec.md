# Security Specification - Arena Gamer

## 1. Data Invariants
- A product cannot have a negative price or stock.
- An order must belong to a user if authenticated, or have valid guest info.
- Delivery slots must be one of the two predefined windows.
- Users cannot change their own roles to 'admin'.

## 2. The Dirty Dozen (Test Matrix)
1. Anonymous user trying to delete a product (Fail)
2. Authenticated user trying to update product price (Fail)
3. Admin (wydex83@gmail.com) updating product stock (Pass)
4. User trying to read all orders (Fail - should only read their own or be blocked if guest)
5. Attacker injecting 5MB string into 'phone' field (Fail)
6. Guest user creating an order with terminal state 'delivered' (Fail)
7. User spoofing another user's ID in an order (Fail)
8. Admin changing order status to 'shipped' (Pass)
9. User updating 'total' of an existing order to 0 (Fail - order total is immutable)
10. Attacker trying to list all users (Fail)
11. User creating order without 'deliveryDate' (Fail)
12. Admin adding a new peripheral (Pass)

## 3. Admin Identity
- Admin: `wydex83@gmail.com`
