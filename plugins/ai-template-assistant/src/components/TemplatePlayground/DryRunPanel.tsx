import { useState, useCallback } from 'react';
import { makeStyles, Theme } from '@material-ui/core/styles';
import {
  Box,
  Typography,
  Button,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Collapse,
  IconButton,
  Chip,
} from '@material-ui/core';
import PlayArrowIcon from '@material-ui/icons/PlayArrow';
import ExpandMoreIcon from '@material-ui/icons/ExpandMore';
import ExpandLessIcon from '@material-ui/icons/ExpandLess';
import DescriptionIcon from '@material-ui/icons/Description';
import FolderIcon from '@material-ui/icons/Folder';
import {
  EmptyState,
  WarningPanel,
  StatusOK,
  StatusError,
  InfoCard,
  Progress,
  LogViewer,
  CodeSnippet,
} from '@backstage/core-components';
import { useDryRun } from './useDryRun';
import { DryRunPanelProps } from './types';

const useStyles = makeStyles((theme: Theme) => ({
  root: {
    width: '100%',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing(2),
  },
  runButton: {
    minWidth: 120,
  },
  resultHeader: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: theme.spacing(1),
    '& > *:first-child': {
      marginRight: theme.spacing(1),
    },
  },
  logSection: {
    marginTop: theme.spacing(2),
  },
  fileList: {
    maxHeight: 300,
    overflow: 'auto',
  },
  fileContent: {
    maxHeight: 300,
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    cursor: 'pointer',
    padding: theme.spacing(1),
    backgroundColor: theme.palette.background.default,
    borderRadius: theme.shape.borderRadius,
    marginTop: theme.spacing(1),
    '&:hover': {
      backgroundColor: theme.palette.action.hover,
    },
  },
  sectionHeaderContent: {
    display: 'flex',
    alignItems: 'center',
    '& > *:first-child': {
      marginRight: theme.spacing(1),
    },
  },
  warningPanel: {
    marginBottom: theme.spacing(2),
  },
  logViewer: {
    height: 200,
    marginTop: theme.spacing(1),
  },
}));

export function DryRunPanel({ template, formValues = {} }: DryRunPanelProps) {
  const classes = useStyles();
  const { isRunning, result, hasDryRunSupport, execute } = useDryRun({
    template,
    formValues,
  });

  const [showLogs, setShowLogs] = useState(false);
  const [showFiles, setShowFiles] = useState(true);
  const [expandedFile, setExpandedFile] = useState<string | null>(null);

  const toggleFile = useCallback((path: string) => {
    setExpandedFile(prev => (prev === path ? null : path));
  }, []);

  const toggleLogs = useCallback(() => {
    setShowLogs(prev => !prev);
  }, []);

  const toggleFiles = useCallback(() => {
    setShowFiles(prev => !prev);
  }, []);

  if (!template) {
    return (
      <EmptyState
        missing="data"
        title="No template loaded"
        description="Select or generate a template to test it with dry-run."
      />
    );
  }

  const canExecute = template.valid && hasDryRunSupport && !isRunning;

  const logsText = result?.logs?.join('\n') || '';

  return (
    <Box className={classes.root}>
      <Box className={classes.header}>
        <Box>
          <Typography variant="h6" component="h2">
            Dry Run
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Test your template without creating actual resources
          </Typography>
        </Box>
        <Button
          variant="contained"
          color="primary"
          startIcon={<PlayArrowIcon />}
          onClick={execute}
          disabled={!canExecute}
          className={classes.runButton}
          aria-label={isRunning ? 'Running dry-run' : 'Run dry-run'}
        >
          {isRunning ? 'Running...' : 'Run Dry-Run'}
        </Button>
      </Box>

      {isRunning && <Progress />}

      {!hasDryRunSupport && (
        <Box className={classes.warningPanel}>
          <WarningPanel
            severity="info"
            title="Dry-run not available"
            message="This feature requires the scaffolder backend to support dry-run mode. Contact your platform team to enable this feature."
          />
        </Box>
      )}

      {!template.valid && (
        <Box className={classes.warningPanel}>
          <WarningPanel
            severity="warning"
            title="Template has validation errors"
            message="Fix the validation errors before running dry-run."
          />
        </Box>
      )}

      {result && (
        <InfoCard
          title={result.success ? 'Dry-run completed' : 'Dry-run failed'}
          subheader={
            <Box className={classes.resultHeader}>
              {result.success ? <StatusOK /> : <StatusError />}
              <Typography variant="body2">
                {result.success
                  ? `Generated ${result.files?.length || 0} files`
                  : result.error}
              </Typography>
            </Box>
          }
        >
          {result.success && (
            <>
              {result.files && result.files.length > 0 && (
                <Box className={classes.logSection}>
                  <Box
                    className={classes.sectionHeader}
                    onClick={toggleFiles}
                    role="button"
                    tabIndex={0}
                    aria-expanded={showFiles}
                    onKeyDown={e => e.key === 'Enter' && toggleFiles()}
                  >
                    <Box className={classes.sectionHeaderContent}>
                      <FolderIcon fontSize="small" />
                      <Typography variant="subtitle2">
                        Generated Files ({result.files.length})
                      </Typography>
                    </Box>
                    <IconButton size="small" aria-hidden="true" tabIndex={-1}>
                      {showFiles ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                    </IconButton>
                  </Box>
                  <Collapse in={showFiles}>
                    <List dense className={classes.fileList} aria-label="Generated files">
                      {result.files.map(file => (
                        <Box key={file.path}>
                          <ListItem
                            button
                            onClick={() => toggleFile(file.path)}
                            aria-expanded={expandedFile === file.path}
                          >
                            <ListItemIcon>
                              <DescriptionIcon fontSize="small" />
                            </ListItemIcon>
                            <ListItemText primary={file.path} />
                            <Chip
                              size="small"
                              label={`${file.content.length} bytes`}
                              variant="outlined"
                            />
                          </ListItem>
                          <Collapse in={expandedFile === file.path}>
                            <Box px={2} pb={1} className={classes.fileContent}>
                              <CodeSnippet
                                text={file.content}
                                language="text"
                                showCopyCodeButton
                              />
                            </Box>
                          </Collapse>
                        </Box>
                      ))}
                    </List>
                  </Collapse>
                </Box>
              )}

              {result.logs && result.logs.length > 0 && (
                <Box className={classes.logSection}>
                  <Box
                    className={classes.sectionHeader}
                    onClick={toggleLogs}
                    role="button"
                    tabIndex={0}
                    aria-expanded={showLogs}
                    onKeyDown={e => e.key === 'Enter' && toggleLogs()}
                  >
                    <Typography variant="subtitle2">
                      Logs ({result.logs.length})
                    </Typography>
                    <IconButton size="small" aria-hidden="true" tabIndex={-1}>
                      {showLogs ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                    </IconButton>
                  </Box>
                  <Collapse in={showLogs}>
                    <Box className={classes.logViewer}>
                      <LogViewer text={logsText} />
                    </Box>
                  </Collapse>
                </Box>
              )}
            </>
          )}
        </InfoCard>
      )}
    </Box>
  );
}
