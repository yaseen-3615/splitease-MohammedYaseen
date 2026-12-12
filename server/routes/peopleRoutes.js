import { Router } from 'express';
import { addPerson, deletePerson, getPeople } from '../controllers/peopleController.js';

const router = Router();

router.get('/', getPeople);
router.post('/', addPerson);
router.delete('/:id', deletePerson);

export default router;

