import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { StatusCard } from '../StatusCard';

describe('StatusCard', () => {
  const defaultProps = {
    isOnDuty: false,
    onToggle: jest.fn(),
    isLoading: false,
    location: null,
    parcelsCount: 0,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders off duty state correctly', () => {
    const { getByText } = render(<StatusCard {...defaultProps} />);
    
    expect(getByText('Off Duty')).toBeTruthy();
    expect(getByText('Go On Duty')).toBeTruthy();
  });

  it('renders on duty state correctly', () => {
    const props = {
      ...defaultProps,
      isOnDuty: true,
      location: { latitude: 12.9716, longitude: 77.5946 },
      parcelsCount: 3,
    };

    const { getByText } = render(<StatusCard {...props} />);
    
    expect(getByText('On Duty')).toBeTruthy();
    expect(getByText('Go Off Duty')).toBeTruthy();
    expect(getByText('3 assigned stops (read-only)')).toBeTruthy();
    expect(getByText('Location tracking active (coarse GPS for privacy)')).toBeTruthy();
  });

  it('shows privacy note when on duty', () => {
    const props = {
      ...defaultProps,
      isOnDuty: true,
    };

    const { getByText } = render(<StatusCard {...props} />);
    
    expect(getByText('Your route choices are never monitored or evaluated')).toBeTruthy();
  });

  it('calls onToggle when button is pressed', () => {
    const onToggle = jest.fn();
    const props = {
      ...defaultProps,
      onToggle,
    };

    const { getByText } = render(<StatusCard {...props} />);
    
    fireEvent.press(getByText('Go On Duty'));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('disables button when loading', () => {
    const props = {
      ...defaultProps,
      isLoading: true,
    };

    const { getByTestId } = render(<StatusCard {...props} />);
    
    // The button should be disabled and show ActivityIndicator
    const button = getByTestId('toggle-button');
    expect(button.props.accessibilityState.disabled).toBe(true);
  });
});