import { pool } from '../config/db.js';
 
export const LoanModel = {
  async createLoan(book_id, member_id, due_date) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
 
      const bookCheck = await client.query('SELECT available_copies FROM books WHERE id = $1', [book_id]);
      if (bookCheck.rows[0].available_copies <= 0) {
        throw new Error('Buku sedang tidak tersedia (stok habis).');
      }
 
      await client.query('UPDATE books SET available_copies = available_copies - 1 WHERE id = $1', [book_id]);
 
      const loanQuery = `
        INSERT INTO loans (book_id, member_id, due_date) 
        VALUES ($1, $2, $3) RETURNING *
      `;
      const result = await client.query(loanQuery, [book_id, member_id, due_date]);
 
      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
 
  async getAllLoans() {
    const query = `
      SELECT l.*, b.title as book_title, m.full_name as member_name 
      FROM loans l
      JOIN books b ON l.book_id = b.id
      JOIN members m ON l.member_id = m.id
    `;
    const result = await pool.query(query);
    return result.rows;
  },
 
  async getTopBorrowers() {
    const query = `
      WITH borrower_stats AS (
        SELECT
          m.id,
          m.full_name,
          m.email,
          m.member_type,
          m.joined_at,
          COUNT(l.id) AS total_loans,
          MAX(l.loan_date) AS last_loan_date
        FROM members m
        JOIN loans l ON l.member_id = m.id
        GROUP BY m.id, m.full_name, m.email, m.member_type, m.joined_at
        ORDER BY total_loans DESC
        LIMIT 3
      ),
      favorite_books AS (
        SELECT DISTINCT ON (l.member_id)
          l.member_id,
          b.title AS favorite_book,
          COUNT(l.book_id) AS borrow_count
        FROM loans l
        JOIN books b ON b.id = l.book_id
        GROUP BY l.member_id, b.title
        ORDER BY l.member_id, borrow_count DESC
      )
      SELECT
        bs.id,
        bs.full_name,
        bs.email,
        bs.member_type,
        bs.joined_at,
        bs.total_loans,
        fb.favorite_book,
        bs.last_loan_date
      FROM borrower_stats bs
      LEFT JOIN favorite_books fb ON fb.member_id = bs.id
      ORDER BY bs.total_loans DESC
    `;
    const result = await pool.query(query);
    return result.rows;
  }
};