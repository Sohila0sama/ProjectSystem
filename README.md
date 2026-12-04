# ProjectSystem

A student marketplace where students can list items for sale, send purchase requests, save listings to a cart, and leave reviews after a purchase.

## Database Design (ERD)

The diagram below shows the seven collections in the database and how they connect: User, Profile, Listing, PurchaseRequest, Review, Cart, and CartItem.

![ERD](docs/Untitled.png)

## Project Structure

- `client`: the frontend of the application.
- `server`: the backend, including the database models.
- `docs`: documentation, including the ERD image.

## Notes

- Each listing is a single item, so the cart does not store quantities.
- Contact details such as phone, faculty, bio, and avatar are stored in the Profile collection, not in User.