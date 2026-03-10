import { makeStyles, Theme } from '@material-ui/core/styles';
import { Box, Typography } from '@material-ui/core';
import { WarningPanel } from '@backstage/core-components';
import { Message } from '../../hooks';
import { ChatResponse } from '../../api/types';

const useStyles = makeStyles((theme: Theme) => ({
  userMessage: {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    padding: theme.spacing(1.5),
    borderRadius: theme.spacing(2),
    marginBottom: theme.spacing(1),
    maxWidth: '80%',
    marginLeft: 'auto',
  },
  assistantMessage: {
    backgroundColor: theme.palette.grey[200],
    color: theme.palette.text.primary,
    padding: theme.spacing(1.5),
    borderRadius: theme.spacing(2),
    marginBottom: theme.spacing(1),
    maxWidth: '80%',
  },
  errorMessage: {
    color: theme.palette.error.main,
    padding: theme.spacing(1.5),
    borderRadius: theme.spacing(2),
    marginBottom: theme.spacing(1),
    backgroundColor: theme.palette.error.light,
    maxWidth: '80%',
  },
  responseDetails: {
    marginTop: theme.spacing(1),
  },
  suggestionsList: {
    margin: 0,
    paddingLeft: theme.spacing(2),
    '& li': {
      marginBottom: theme.spacing(0.5),
    },
  },
}));

interface ChatMessageProps {
  message: Message;
}

interface SuggestionsProps {
  suggestions: string[];
}

function Suggestions({ suggestions }: SuggestionsProps) {
  const classes = useStyles();

  if (suggestions.length === 0) return null;

  return (
    <WarningPanel severity="info" title="Suggestions">
      <ul className={classes.suggestionsList}>
        {suggestions.map((suggestion, idx) => (
          <li key={idx}>
            <Typography variant="body2">{suggestion}</Typography>
          </li>
        ))}
      </ul>
    </WarningPanel>
  );
}

interface ValidationWarningsProps {
  errors: string[];
}

function ValidationWarnings({ errors }: ValidationWarningsProps) {
  const classes = useStyles();

  if (errors.length === 0) return null;

  return (
    <WarningPanel severity="warning" title="Validation Warnings">
      <ul className={classes.suggestionsList}>
        {errors.map((error, idx) => (
          <li key={idx}>
            <Typography variant="body2">{error}</Typography>
          </li>
        ))}
      </ul>
    </WarningPanel>
  );
}

interface ResponseDetailsProps {
  response: ChatResponse;
}

function ResponseDetails({ response }: ResponseDetailsProps) {
  const classes = useStyles();

  const hasSuggestions = response.suggestions && response.suggestions.length > 0;
  const hasValidationErrors = response.validationErrors && response.validationErrors.length > 0;

  if (!hasSuggestions && !hasValidationErrors) return null;

  return (
    <Box className={classes.responseDetails}>
      {response.suggestions && <Suggestions suggestions={response.suggestions} />}
      {response.validationErrors && <ValidationWarnings errors={response.validationErrors} />}
    </Box>
  );
}

/**
 * Renders a single chat message with appropriate styling based on the message role.
 */
export function ChatMessage({ message }: ChatMessageProps) {
  const classes = useStyles();

  const getClassName = (): string => {
    switch (message.role) {
      case 'error':
        return classes.errorMessage;
      case 'user':
        return classes.userMessage;
      default:
        return classes.assistantMessage;
    }
  };

  return (
    <Box className={getClassName()}>
      <Typography variant="body2">{message.content}</Typography>
      {message.response && <ResponseDetails response={message.response} />}
    </Box>
  );
}
