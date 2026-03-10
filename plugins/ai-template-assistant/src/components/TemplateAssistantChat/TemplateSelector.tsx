import { useState, useCallback, useEffect } from 'react';
import { makeStyles, Theme } from '@material-ui/core/styles';
import {
  TextField,
  Box,
  Chip,
  Typography,
  Collapse,
  IconButton,
} from '@material-ui/core';
import Autocomplete from '@material-ui/lab/Autocomplete';
import ExpandMoreIcon from '@material-ui/icons/ExpandMore';
import ExpandLessIcon from '@material-ui/icons/ExpandLess';
import { useApi } from '@backstage/core-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { Entity } from '@backstage/catalog-model';
import { Progress, WarningPanel, CodeSnippet } from '@backstage/core-components';
import { stringify as yamlStringify } from 'yaml';

const useStyles = makeStyles((theme: Theme) => ({
  root: {
    display: 'flex',
    flexDirection: 'column',
  },
  selectorRow: {
    display: 'flex',
    alignItems: 'center',
  },
  autocomplete: {
    flex: 1,
  },
  option: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  optionTitle: {
    fontWeight: 500,
  },
  optionDescription: {
    fontSize: '0.75rem',
    color: theme.palette.text.secondary,
  },
  optionMeta: {
    display: 'flex',
    marginTop: theme.spacing(0.5),
    '& > *': {
      marginRight: theme.spacing(0.5),
    },
  },
  yamlPreview: {
    marginTop: theme.spacing(1),
    maxHeight: 200,
    overflow: 'auto',
  },
  previewHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    cursor: 'pointer',
    marginTop: theme.spacing(1),
  },
  loadingContainer: {
    padding: theme.spacing(1),
  },
}));

interface TemplateOption {
  entity: Entity;
  title: string;
  description: string;
  name: string;
  type: string;
}

export interface TemplateSelectorProps {
  onTemplateSelect: (yaml: string) => void;
  selectedYaml?: string;
}

/**
 * Component for selecting existing templates from the Backstage catalog.
 * Displays a searchable dropdown with template previews.
 */
export function TemplateSelector({ onTemplateSelect, selectedYaml }: TemplateSelectorProps) {
  const classes = useStyles();
  const catalogApi = useApi(catalogApiRef);

  const [templates, setTemplates] = useState<TemplateOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateOption | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchTemplates = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await catalogApi.getEntities({
          filter: { kind: 'Template' },
        });

        if (cancelled) return;

        const templateOptions: TemplateOption[] = response.items.map(entity => ({
          entity,
          title: entity.metadata.title || entity.metadata.name,
          description: entity.metadata.description || '',
          name: entity.metadata.name,
          type: (entity.spec as Record<string, unknown>)?.type as string || 'unknown',
        }));

        setTemplates(templateOptions);
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e : new Error('Failed to load templates'));
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchTemplates();

    return () => {
      cancelled = true;
    };
  }, [catalogApi]);

  const handleTemplateChange = useCallback(
    (_event: unknown, value: TemplateOption | null) => {
      setSelectedTemplate(value);

      if (value) {
        const yaml = yamlStringify(value.entity, {
          indent: 2,
          lineWidth: 0,
        });
        onTemplateSelect(yaml);
      } else {
        onTemplateSelect('');
      }
    },
    [onTemplateSelect],
  );

  const togglePreview = useCallback(() => {
    setShowPreview(prev => !prev);
  }, []);

  if (error) {
    return (
      <WarningPanel
        severity="error"
        title="Failed to load templates"
        message={error.message}
      />
    );
  }

  return (
    <Box className={classes.root}>
      {loading && (
        <Box className={classes.loadingContainer}>
          <Progress />
        </Box>
      )}

      <Box className={classes.selectorRow}>
        <Autocomplete
          className={classes.autocomplete}
          options={templates}
          loading={loading}
          value={selectedTemplate}
          onChange={handleTemplateChange}
          getOptionLabel={option => option.title}
          getOptionSelected={(option, value) => option.name === value.name}
          renderOption={option => (
            <Box className={classes.option}>
              <Typography className={classes.optionTitle}>{option.title}</Typography>
              {option.description && (
                <Typography className={classes.optionDescription}>
                  {option.description.length > 100
                    ? `${option.description.substring(0, 100)}...`
                    : option.description}
                </Typography>
              )}
              <Box className={classes.optionMeta}>
                <Chip size="small" label={option.name} variant="outlined" />
                <Chip size="small" label={option.type} color="primary" variant="outlined" />
              </Box>
            </Box>
          )}
          renderInput={params => (
            <TextField
              {...params}
              label="Select Existing Template (optional)"
              placeholder="Search templates..."
              variant="outlined"
              size="small"
            />
          )}
          noOptionsText={loading ? 'Loading templates...' : 'No templates found'}
          disabled={loading}
        />
      </Box>

      {selectedTemplate && selectedYaml && (
        <>
          <Box
            className={classes.previewHeader}
            onClick={togglePreview}
            role="button"
            tabIndex={0}
            aria-expanded={showPreview}
            onKeyDown={e => e.key === 'Enter' && togglePreview()}
          >
            <Typography variant="caption" color="textSecondary">
              Template YAML Preview
            </Typography>
            <IconButton size="small" aria-hidden="true" tabIndex={-1}>
              {showPreview ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </IconButton>
          </Box>
          <Collapse in={showPreview}>
            <Box className={classes.yamlPreview}>
              <CodeSnippet text={selectedYaml} language="yaml" showCopyCodeButton />
            </Box>
          </Collapse>
        </>
      )}
    </Box>
  );
}
