# Architecture

React Router and Context provide storefront and employee layouts. Express routes select role middleware and call controllers. Mongoose models store customer, catalogue and order state. Keep this modular monolith. Place pricing, inventory movements and settlement behind shared services for checkout and POS. Only emit external notifications after transaction commit. Keep AI outside financial writes.
