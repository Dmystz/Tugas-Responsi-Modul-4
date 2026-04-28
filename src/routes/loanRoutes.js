import express from 'express';
import { LoanController } from '../controllers/loanController.js';
 
const router = express.Router();
 
// IMPORTANT: /top-borrowers harus didefinisikan SEBELUM route /:id
// agar Express tidak mengira "top-borrowers" sebagai parameter id
router.get('/top-borrowers', LoanController.getTopBorrowers);
 
router.get('/', LoanController.getLoans);
router.post('/', LoanController.createLoan);
 
export default router;