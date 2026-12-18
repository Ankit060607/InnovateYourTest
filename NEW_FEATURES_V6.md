# V6 changes

**Books: free, straight to the official site**
- Books are always free. The student picks Class > Board (> Subject) and taps **Open book on official site**, which opens the publisher's page directly in a new tab. No payment, no sign in.
- Default links per board are in `server/src/routes/library.js` (`OFFICIAL`): NCERT textbook page for CBSE / UP / Bihar / MP / Rajasthan / other, CISCE for ICSE. Please open each once and confirm they are right for you.
- **Platform admin > Papers and books**: paste an exact book or chapter link on any book pack, or use **"one official link for many packs"** to set one link for a whole board or class.

**Papers: bulk upload, paid before reading**
- In a pack's **Files**, select many PDFs at once. The title comes from the file name and the year is read from it (`maths_2023.pdf`), or pick one year for all. Progress is shown, failed files are listed, duplicates are skipped.
- Papers stay behind Razorpay: the files open only after payment is verified.

**Website menu**
- **Papers** and **Books** are now in the top menu (and the phone menu).

**Small improvements**
- The Class / Board / Subject choice is remembered while the tab is open.
