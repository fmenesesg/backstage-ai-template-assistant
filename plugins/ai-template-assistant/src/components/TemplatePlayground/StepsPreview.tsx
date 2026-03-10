import { makeStyles, Theme } from '@material-ui/core/styles';
import {
  Box,
  Typography,
  Stepper,
  Step,
  StepLabel,
  StepContent,
  Chip,
  Tooltip,
} from '@material-ui/core';
import PlayArrowIcon from '@material-ui/icons/PlayArrow';
import CodeIcon from '@material-ui/icons/Code';
import { EmptyState, CodeSnippet } from '@backstage/core-components';
import { ACTION_DESCRIPTIONS } from './constants';
import { StepsPreviewProps } from './types';

const useStyles = makeStyles((theme: Theme) => ({
  root: {
    width: '100%',
  },
  stepper: {
    padding: theme.spacing(2),
    backgroundColor: 'transparent',
  },
  stepLabel: {
    '& .MuiStepLabel-label': {
      fontWeight: 500,
    },
  },
  actionChip: {
    fontFamily: 'monospace',
    fontSize: '0.75rem',
  },
  stepContent: {
    paddingLeft: theme.spacing(1),
  },
  conditionalChip: {
    backgroundColor: theme.palette.warning.light,
    color: theme.palette.warning.contrastText,
    marginLeft: theme.spacing(1),
  },
  stepHeader: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    '& > *': {
      marginRight: theme.spacing(1),
    },
  },
  stepIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
    height: 24,
    borderRadius: '50%',
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    fontSize: '0.75rem',
    fontWeight: 'bold',
  },
  inputHeader: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: theme.spacing(0.5),
    '& > *:first-child': {
      marginRight: theme.spacing(0.5),
    },
  },
  inputSection: {
    marginTop: theme.spacing(1),
    '& pre': {
      maxHeight: 150,
      overflow: 'auto',
    },
  },
}));

function StepIcon({ index, classes }: { index: number; classes: ReturnType<typeof useStyles> }) {
  return (
    <Box className={classes.stepIcon}>
      {index + 1}
    </Box>
  );
}

export function StepsPreview({ steps }: StepsPreviewProps) {
  const classes = useStyles();

  if (steps.length === 0) {
    return (
      <EmptyState
        missing="data"
        title="No steps defined"
        description="This template has no execution steps defined. Steps define the actions that will be performed when the template is executed."
      />
    );
  }

  return (
    <Box className={classes.root}>
      <Stepper orientation="vertical" className={classes.stepper}>
        {steps.map((step, index) => (
          <Step key={step.id} active expanded>
            <StepLabel
              className={classes.stepLabel}
              StepIconComponent={() => <StepIcon index={index} classes={classes} />}
            >
              <Box className={classes.stepHeader}>
                <Typography variant="body1">{step.name}</Typography>
                <Tooltip title={ACTION_DESCRIPTIONS[step.action] || 'Custom action'}>
                  <Chip
                    size="small"
                    icon={<PlayArrowIcon style={{ fontSize: 14 }} />}
                    label={step.action}
                    className={classes.actionChip}
                    variant="outlined"
                    color="primary"
                  />
                </Tooltip>
                {step.if && (
                  <Tooltip title={`Condition: ${step.if}`}>
                    <Chip
                      size="small"
                      label="conditional"
                      className={classes.conditionalChip}
                    />
                  </Tooltip>
                )}
              </Box>
            </StepLabel>
            <StepContent className={classes.stepContent}>
              {step.input && Object.keys(step.input).length > 0 && (
                <Box className={classes.inputSection}>
                  <Box className={classes.inputHeader}>
                    <CodeIcon fontSize="small" color="action" />
                    <Typography variant="caption" color="textSecondary">
                      Input parameters:
                    </Typography>
                  </Box>
                  <CodeSnippet
                    text={JSON.stringify(step.input, null, 2)}
                    language="json"
                    showCopyCodeButton
                  />
                </Box>
              )}
              {step.if && (
                <Box mt={1}>
                  <Typography variant="caption" color="textSecondary">
                    Runs when: <code>{step.if}</code>
                  </Typography>
                </Box>
              )}
            </StepContent>
          </Step>
        ))}
      </Stepper>
    </Box>
  );
}
