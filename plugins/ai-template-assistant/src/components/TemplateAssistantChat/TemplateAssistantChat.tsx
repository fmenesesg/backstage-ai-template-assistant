import { useState, useCallback } from 'react';
import { makeStyles, Theme } from '@material-ui/core/styles';
import { Typography, List, ListItem, Box } from '@material-ui/core';
import { InfoCard, Progress, EmptyState } from '@backstage/core-components';
import { useChat } from '../../hooks';
import { ChatResponse } from '../../api/types';
import { ChatMessage } from './ChatMessage';
import { ChatInput } from './ChatInput';
import { TemplateSelector } from './TemplateSelector';

const useStyles = makeStyles((theme: Theme) => ({
  root: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    minHeight: 400,
  },
  messageList: {
    flex: 1,
    overflow: 'auto',
    padding: theme.spacing(2),
    backgroundColor: theme.palette.background.default,
  },
  templateSelector: {
    padding: theme.spacing(2),
    borderBottom: `1px solid ${theme.palette.divider}`,
  },
  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1.5),
    '& > *:first-child': {
      marginRight: theme.spacing(1),
    },
  },
  emptyState: {
    textAlign: 'center',
    padding: theme.spacing(2),
  },
  infoCard: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
  },
}));

export interface TemplateAssistantChatProps {
  existingTemplate?: string;
  onExistingTemplateChange?: (template: string) => void;
  onResponseReceived?: (response: ChatResponse) => void;
}

export function TemplateAssistantChat({
  existingTemplate = '',
  onExistingTemplateChange,
  onResponseReceived,
}: TemplateAssistantChatProps) {
  const classes = useStyles();
  const [localExistingTemplate, setLocalExistingTemplate] = useState(existingTemplate);

  const { messages, isLoading, sendMessage } = useChat({
    onResponseReceived,
  });

  const handleTemplateSelect = useCallback(
    (yaml: string) => {
      setLocalExistingTemplate(yaml);
      onExistingTemplateChange?.(yaml);
    },
    [onExistingTemplateChange],
  );

  const handleSend = useCallback(
    (message: string) => {
      sendMessage(message, localExistingTemplate);
    },
    [sendMessage, localExistingTemplate],
  );

  return (
    <InfoCard
      title="Chat"
      subheader="Describe what template you want to create or modify"
      noPadding
      className={classes.infoCard}
    >
      <Box className={classes.templateSelector}>
        <TemplateSelector
          onTemplateSelect={handleTemplateSelect}
          selectedYaml={localExistingTemplate}
        />
      </Box>

      <List className={classes.messageList}>
        {messages.length === 0 && (
          <Box className={classes.emptyState}>
            <EmptyState
              missing="info"
              title="Start a conversation"
              description='Try: "Create a template for a Node.js microservice with Docker support"'
            />
          </Box>
        )}

        {messages.map(message => (
          <ListItem
            key={message.id}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
          >
            <ChatMessage message={message} />
          </ListItem>
        ))}

        {isLoading && (
          <ListItem>
            <Box className={classes.loadingContainer}>
              <Progress />
              <Typography variant="body2" color="textSecondary">
                Generating template...
              </Typography>
            </Box>
          </ListItem>
        )}
      </List>

      <ChatInput onSend={handleSend} isLoading={isLoading} />
    </InfoCard>
  );
}
