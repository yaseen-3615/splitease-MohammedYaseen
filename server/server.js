import cors from 'cors';
import 'dotenv/config';
import express from 'express';
import { connectDatabase } from './config/database.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import expenseRoutes from './routes/expenseRoutes.js';
import peopleRoutes from './routes/peopleRoutes.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'spliteasy-server' });
});

app.use('/api/people', peopleRoutes);
app.use('/api/expenses', expenseRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
  await connectDatabase(mongoUri);
  app.listen(PORT, () => {
    console.log(`SplitEasy API running on http://localhost:${PORT}`);
  });
}

if (process.env.NODE_ENV !== 'test') {
  startServer().catch((err) => {
    console.error('Failed to start SplitEasy server:', err.message);
    process.exit(1);
  });
}

export default app;
