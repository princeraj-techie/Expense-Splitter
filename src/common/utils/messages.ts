import messages from '../../config/messages.json';

type MessageTree = Record<string, unknown>;

export const getMessage = (key: string, replacements: Record<string, string | number> = {}): string => {
  const parts = key.split('.');
  let message: unknown = messages as MessageTree;

  for (const part of parts) {
    if (message === undefined || message === null || typeof message !== 'object') {
      return key;
    }
    message = (message as MessageTree)[part];
  }

  if (typeof message !== 'string') return key;

  let formattedMessage = message;
  Object.keys(replacements).forEach((placeholder) => {
    const regex = new RegExp(`{${placeholder}}`, 'g');
    formattedMessage = formattedMessage.replace(regex, String(replacements[placeholder]));
  });

  return formattedMessage;
};
