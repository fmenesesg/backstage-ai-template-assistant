import { useCallback } from 'react';
import { makeStyles, Theme } from '@material-ui/core/styles';
import {
  Paper,
  Typography,
  Box,
  IconButton,
  Tooltip,
  Chip,
} from '@material-ui/core';
import FileCopyIcon from '@material-ui/icons/FileCopy';
import GetAppIcon from '@material-ui/icons/GetApp';
import CheckCircleIcon from '@material-ui/icons/CheckCircle';
import ErrorIcon from '@material-ui/icons/Error';
import { CodeSnippet } from '@backstage/core-components';

const useStyles = makeStyles((theme: Theme) => ({
  root: {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing(1, 2),
    borderBottom: `1px solid ${theme.palette.divider}`,
    backgroundColor: theme.palette.background.paper,
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
  },
  content: {
    flex: 1,
    overflow: 'auto',
    '& pre': {
      margin: 0,
      borderRadius: 0,
    },
  },
  emptyState: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    padding: theme.spacing(4),
    textAlign: 'center',
  },
  actions: {
    display: 'flex',
    gap: theme.spacing(0.5),
  },
  validChip: {
    backgroundColor: theme.palette.success.light,
    color: theme.palette.success.contrastText,
  },
  invalidChip: {
    backgroundColor: theme.palette.error.light,
    color: theme.palette.error.contrastText,
  },
}));

export interface TemplatePreviewProps {
  template?: string;
  title?: string;
  isValid?: boolean;
  validationErrors?: string[];
}

export const TemplatePreview = ({
  template,
  title = 'Template Preview',
  isValid,
  validationErrors = [],
}: TemplatePreviewProps) => {
  const classes = useStyles();

  const handleCopy = useCallback(() => {
    if (template) {
      navigator.clipboard.writeText(template);
    }
  }, [template]);

  const handleDownload = useCallback(() => {
    if (template) {
      const blob = new Blob([template], { type: 'text/yaml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'template.yaml';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  }, [template]);

  return (
    <Paper className={classes.root} elevation={2}>
      <Box className={classes.header}>
        <Box className={classes.headerLeft}>
          <Typography variant="subtitle1">{title}</Typography>
          {template && isValid !== undefined && (
            <Chip
              size="small"
              icon={isValid ? <CheckCircleIcon /> : <ErrorIcon />}
              label={isValid ? 'Valid' : `${validationErrors.length} issues`}
              className={isValid ? classes.validChip : classes.invalidChip}
            />
          )}
        </Box>
        {template && (
          <Box className={classes.actions}>
            <Tooltip title="Copy to clipboard">
              <IconButton size="small" onClick={handleCopy}>
                <FileCopyIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Download as YAML">
              <IconButton size="small" onClick={handleDownload}>
                <GetAppIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        )}
      </Box>

      <Box className={classes.content}>
        {template ? (
          <CodeSnippet
            text={template}
            language="yaml"
            showLineNumbers
            showCopyCodeButton={false}
          />
        ) : (
          <Box className={classes.emptyState}>
            <Typography color="textSecondary">
              No template generated yet.
              <br />
              Use the chat to create or modify a template.
            </Typography>
          </Box>
        )}
      </Box>
    </Paper>
  );
};
