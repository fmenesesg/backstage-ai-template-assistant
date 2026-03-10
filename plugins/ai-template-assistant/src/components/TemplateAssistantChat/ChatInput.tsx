import { useState, useCallback, KeyboardEvent, ChangeEvent } from 'react';
import { makeStyles, Theme } from '@material-ui/core/styles';
import { Box, TextField, Button, CircularProgress } from '@material-ui/core';
import SendIcon from '@material-ui/icons/Send';

const useStyles = makeStyles((theme: Theme) => ({
  inputArea: {
    display: 'flex',
    padding: theme.spacing(2),
    gap: theme.spacing(1),
    borderTop: `1px solid ${theme.palette.divider}`,
  },
  textField: {
    flex: 1,
  },
}));

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  isLoading?: boolean;
}

export function ChatInput({ onSend, disabled = false, isLoading = false }: ChatInputProps) {
  const classes = useStyles();
  const [input, setInput] = useState('');

  const handleSend = useCallback(() => {
    if (!input.trim() || disabled || isLoading) return;
    onSend(input.trim());
    setInput('');
  }, [input, disabled, isLoading, onSend]);

  const handleKeyPress = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        handleSend();
      }
    },
    [handleSend],
  );

  const handleChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setInput(event.target.value);
  }, []);

  return (
    <Box className={classes.inputArea}>
      <TextField
        className={classes.textField}
        placeholder="Describe the template you want to create..."
        variant="outlined"
        size="small"
        value={input}
        onChange={handleChange}
        onKeyPress={handleKeyPress}
        disabled={disabled || isLoading}
        multiline
        maxRows={4}
        aria-label="Chat input"
      />
      <Button
        variant="contained"
        color="primary"
        onClick={handleSend}
        disabled={!input.trim() || disabled || isLoading}
        endIcon={isLoading ? <CircularProgress size={16} /> : <SendIcon />}
        aria-label="Send message"
      >
        Send
      </Button>
    </Box>
  );
}
