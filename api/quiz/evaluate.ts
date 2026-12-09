import {
  handleQuizEvaluateRequest,
  type ApiRequestLike,
  type ApiResponseLike,
} from '../../server/quizAi';

export default async function handler(
  req: ApiRequestLike,
  res: ApiResponseLike,
): Promise<void> {
  await handleQuizEvaluateRequest(req, res);
}
