/** What Premium costs, and where the money goes */
export const PRICE = 500
export const UPI_ID = 'katarisreelasya@ibl'

/** Opens a UPI app with everything filled in. qr.ts holds the same link as a picture. */
export const PAY_LINK = `upi://pay?pa=${UPI_ID}&pn=UkeSync&am=${PRICE}.00&cu=INR&tn=UkeSync%20Premium`
